# AWS Emulator F009/F010 変更分析

- 変更 ID: `AWS-EMULATOR-F009-F010`
- 依頼: AWS Emulator 連携を追加し、F009/F010 を検証する
- 日付: 2026-12-27
- 状態: 下書き
- 要件: `REQ-002`, `REQ-005`, `REQ-006`, `REQ-007`
- 機能: `FUNC-004`, `FUNC-006`, `FUNC-009`, `FUNC-010`
- 関連仕様: [要件 v1.0](./requirements-v1.0.md)、[機能仕様 v1.0](../specifications/functional-specifications-v1.0.md)、[AWS 連携 v1.0](../architecture/aws-integration-v1.0.md)、[TD-002](../test-design/v1.0-test-design.md)

## 背景と課題

v1.0 アプリケーションには endpoint を注入できる S3 / SQS SDK client があるが、Compose では依存サービスを起動していない。`TR-002` では F009 の upload/download/delete と F010 の worker 処理を未検証として記録している。また、添付ファイルのエラー処理では、S3 の通信・サービス障害を一般的な `500` ではなく、仕様で定めた `503` に変換する必要がある。

AWS 公式の [`aws/aws-emulator` README](https://github.com/aws/aws-emulator) と [AWS Emulator User Guide](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html) では、AWS API emulator であることが確認できる。[Docker guide](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html) によると、AWS は事前ビルド済みイメージを公開していないため、AWS が公開する package からイメージを build する必要がある。[fidelity guide](https://docs.aws.amazon.com/emulator/latest/userguide/fidelity.html) には、操作ごとのサポート状況と制約が記載されている。Compose 連携では、既存の S3/SQS endpoint 変数、emulator が生成する TLS 証明書と認証情報、一度だけ実行するリソース初期化処理を使用する。

## 変更内容と受入基準

| ID | 前提・条件 | 操作・契機 | 期待結果・観測可能な結果 |
| --- | --- | --- | --- |
| AC-001 | Docker Compose とビルド前提条件が利用可能である。 | `docker compose up --build -d` で stack を起動する。 | フロントエンド、バックエンド、worker、DynamoDB Local、AWS Emulator が起動する。初期化処理はバックエンド/worker が利用する前に bucket `task-attachments` と queue `task-created-events` を作成する。 |
| AC-002 | 認証済み利用者がタスクを所有し、AWS Emulator が正常である。 | API 経由で添付をアップロード、ダウンロード、削除する。 | S3 に保存した内容をバイト単位で同じ内容として取得できる。削除は `204` を返し、添付メタデータを削除し、その後のアクセスは `404` となる。 |
| AC-003 | AWS Emulator と worker が正常である。 | タスクを登録し、期限付きポーリングでイベント状態を確認する。 | イベントが SQS に送信され、worker によって処理され、ポーリング期限までに API が `processed` を返す。 |
| AC-004 | アプリケーションの実行中に AWS Emulator を停止する。 | 添付をアップロードし、タスクを登録する。 | 添付アップロードは成功したように見える応答を返さず `503` となる。タスク登録は成功し、状態 API から `eventStatus=failed` を確認できる。 |
| AC-005 | 変更後の backend と Compose を使用する。 | 既存の Vitest suite と API smoke script を実行する。 | 既存の回帰確認が引き続き有効で、両 script が起動中の emulator に対する S3/SQS 正常系を検証する。smoke script では emulator 停止時の失敗も確認できる。 |
| AC-006 | 実装とテスト実行が完了している。 | 仕様と運用証跡を更新する。 | AWS 連携、F009/F010 の検証状態、`TR-003` に、実際の環境、コマンド、commit SHA、結果、失敗、修正が正確に記録されている。 |
| AC-007 | v1.0 文書で制限や振る舞いが未定義である。 | PR を準備する。 | 未決定事項として記録し、代替 emulator を選定したり、retry、DLQ、部分成功の保証を新たに定めたりしない。 |

## トレーサビリティと影響

- 要件: 影響あり `REQ-005`、`REQ-006`、`REQ-007`。回帰確認対象 `REQ-002`。変更なし `REQ-001`、`REQ-003`、`REQ-004`、`REQ-008`、`REQ-009`。
- 機能: 影響あり `FUNC-009`、`FUNC-010`。関連する回帰確認対象 `FUNC-004`、`FUNC-006`。変更なし `FUNC-001`〜`FUNC-003`、`FUNC-005`、`FUNC-007`、`FUNC-008`。
- インターフェース/データ: S3/SQS endpoint の注入と API 契約を維持する。`task-attachments` と `task-created-events` を用意し、タスク添付メタデータと `eventStatus` は v1.0 の形式を維持する。
- 品質観点: `QV-008` 相互運用性、`QV-017` 無欠陥性、`QV-019` フォールトトレランス、`QV-021` 機密性、`QV-022` 完全性、`QV-029` 分析可能性、`QV-031` テスト容易性。
- 影響する成果物: Compose、AWS/全体アーキテクチャ、API とデータベースの説明、F009/F010 機能仕様の検証記録、要件の制約、テスト設計、backend の添付エラー変換、Vitest/API smoke test、新規 `TR-003`。
- 回帰確認領域: Compose の起動準備・初期化、Node.js TLS 信頼設定、DynamoDB 永続化、利用者/タスク所有権確認、タスク削除、イベント状態遷移、テスト後のクリーンアップ。

## 公式文書の確認

- AWS Emulator は AWS の公式プロジェクトで、モデル化された AWS API をサポートする。未実装 API は HTTP `501` (`NotImplemented`) を返す。
- 公式 Docker guide によると、AWS は事前ビルド済みイメージを公開していない。Linux package から build し、コンテナーの bind address を `0.0.0.0` に設定する。
- 公式 SDK guide では単一の HTTPS endpoint、実行ごとに生成される SigV4 認証情報と CA 証明書を使う。S3 request では IP endpoint と path-style addressing が必要である。アプリケーションはすでに path-style S3 request を使用している。SDK 接続方式を変えずに、Compose から emulator の認証情報を渡して CA を信頼させる。
- Emulator のリソースはメモリ上にあり、emulator 停止時に失われる。Telemetry は既定で有効なため、Compose service では無効化する。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| 今後の再現可能な build に向けて、AWS Emulator package のどの release を固定するか。現在の公式 Docker 手順は `LTS/latest` を取得する。 | 後日のイメージ再 build で、より新しい emulator build が使われる可能性がある。選択した公式 package は記録済みで、release の固定は今後の判断事項。 | 未決定; プロジェクト責任者 |
| どの retry、dead-letter queue、重複イベント/冪等性、visibility timeout の保証が必要か。 | この変更では既存の単一メッセージ正常系と明示的な enqueue 失敗だけを検証し、配信保証は定めない。 | 未決定; 要件責任者 |
| S3 object の変更成功後に DynamoDB metadata の変更が失敗した場合、どのような補償が必要か。 | 部分的な処理により孤立 object または古い metadata が残り得る。現行 v1.0 の受入基準は復旧方法を定義していない。 | 未決定; 要件責任者 |
| AWS Emulator はセキュリティテストや本番環境向けではなく、AWS IAM policy も評価しない。 | この連携検査に合格しても、IAM policy の動作、本番環境との忠実性、セキュリティは検証できない。 | 制約; テスト責任者 |
| AWS Emulator は S3/SQS リソースをメモリ上だけに保持する。 | emulator の再起動で bucket の内容と queue message が失われる。初期化処理は bucket と queue を再作成するが、ファイル/タスクデータは復元しない。 | 制約; 運用責任者 |

## 検証方針

[TD-003](../test-design/aws-emulator-f009-f010-test-design.md) に従い、Compose 初期化、API レベルの S3 upload/download/delete、期限付きポーリングによる SQS 処理、emulator を実際に停止した場合の失敗を確認する。必要に応じて既存の回帰 suite と frontend/backend の検査を実行する。実際のコマンド出力と検証対象の source commit を `TR-003` に記録し、実行できない検査は未実行として報告する。
