# AWS 連携仕様 v1.0

- Version: 1.0
- Revision: CR-002
- Status: Draft（DynamoDB Local と AWS Emulator の S3/SQS 接続を検証済み）
- 要件: REQ-005〜REQ-009
- 機能: FUNC-009、FUNC-010
- アーキテクチャ: [architecture-v1.0.md](./architecture-v1.0.md)
- DB 設計: [database-design-v1.0.md](./database-design-v1.0.md)
- API: [api-specification-v1.0.yaml](./api-specification-v1.0.yaml)
- Test design: [TD-002](../test-design/v1.0-test-design.md)、[TD-003](../test-design/aws-emulator-f009-f010-test-design.md)
- CR-002 analysis/design: [CR-002](../requirements/change-analysis-cr-002.md)、[TD-006](../test-design/cr-002-test-design.md)

## 改訂履歴

| Revision | Date | Change |
| --- | --- | --- |
| CR-002 | 2026-12-28 | S3 新規添付の上限を5 MiBとし、multipart Content-Type を指定4種に制限。 |

## サービスと論理リソース

| AWS 互換サービス | 実装/エミュレーター | 論理名 | 永続化 | 状態 |
| --- | --- | --- | --- | --- |
| DynamoDB | AWS 公式 DynamoDB Local | Table `TaskApp` | bind mount `.local/dynamodb/` | 採用。AWS 開発者ガイドにダウンロード可能版・Docker イメージの記載あり。 |
| S3 | AWS 公式 [AWS Emulator](https://github.com/aws/aws-emulator) Compose service `aws-emulator` | Bucket `task-attachments` | Emulator process memory | 採用。起動後 `aws-emulator-init` が bucket を存在確認し、必要なら作成する。 |
| SQS | AWS 公式 [AWS Emulator](https://github.com/aws/aws-emulator) Compose service `aws-emulator` | Queue `task-created-events` | Emulator process memory | 採用。起動後 `aws-emulator-init` が queue を作成し、返却 URL を Compose volume `aws-emulator-state` に保存する。 |

AWS Emulator の [公式 README](https://github.com/aws/aws-emulator) と [User Guide](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html) は、AWS Emulator が AWS API のローカル emulator であることを説明する。[Docker guide](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html) に従い、AWS が公開する Amazon Linux package からイメージを build する（prebuilt image は公開されていない）。今回の検証 package は version `1.0.1405`、commit `b312b609ac38acca148809c90535b4408e5b9e99`（2026-12-27）。Dockerfile は公式 guide の `LTS/latest` を使用するため、将来 build の version 固定方針は未決定。

AWS Emulator のリソースは memory 上に保持され、process 停止で消える。Telemetry は既定で有効なため Compose では無効化する。[Fidelity guide](https://docs.aws.amazon.com/emulator/latest/userguide/fidelity.html) のとおり、未実装 API は `501 NotImplemented` となり、AWS Emulator は security testing / production 用ではない。

## 接続契約

- AWS SDK v3 を用いる。
- DynamoDB endpoint は Compose 内 `http://dynamodb-local:8000`。
- S3/SQS endpoint は Compose 内 `https://aws-emulator:9297`。既存の `S3_ENDPOINT` / `SQS_ENDPOINT` 注入と SDK 接続方式を使用する。S3 は path-style addressing を使う。
- Emulator は per-run SigV4 credential と `ca.pem` を生成する。Compose wrapper は credential file から AWS SDK が既に使う環境変数を設定し、`NODE_EXTRA_CA_CERTS` で CA を信頼する。公式証明書の SAN は `localhost`/loopback のため、Compose の `AWS_EMULATOR_TLS_SERVERNAME=localhost` により hostname を検証する。証明書・SigV4 検証は無効化しない。
- `aws-emulator-init` は S3 `HeadBucket` 後、存在しない場合だけ `CreateBucket` を実行し、SQS `CreateQueue` の返却 URL を `aws-emulator-state` volume に保存する。Backend/Worker wrapper がその queue URL を `SQS_QUEUE_URL` として渡す。`docker compose up` は health check 完了後に初期化を行い、その正常終了後に backend/worker を開始する。
- DynamoDB table 名は `TaskApp`。開発用 seed 認証情報と Emulator の一時 credential は本番 AWS 認証情報と共有しない。

## 処理フロー

### F009 添付

1. API はログイン利用者のタスク所有権、新規アップロードの5 MiB上限、multipart part の申告 Content-Type が `image/png`、`image/jpeg`、`application/pdf`、`text/plain` のいずれかであることを検証する。検証エラーは `400` とし、S3 への upload と DynamoDB metadata 登録を行わない。
2. 検証後に S3 互換ストレージへ upload し、DynamoDB にメタデータを保持する。download/delete は所有権を検証して既存 object/metadata を扱う。
3. 未構成・障害は `503` で明示し、成功形の metadata/URL を返さない。
4. S3 object 操作と DynamoDB metadata 操作の間で部分失敗した場合の補償順序・孤立 object 回収方針は未決定。
5. ファイル内容のシグネチャ検証は行わない。Content-Type 偽装検証の範囲と、既存の5 MiB超/非許可 Content-Type 添付の将来の扱いは未決定。現変更では既存 object/metadata を変更せず、新規 upload の検証を既存 download/delete に遡及適用しない。

### F010 イベント

1. タスク登録時に `task-created-events` へ `taskId` と `ownerId` を含むイベントを送る。
2. Worker はキューからイベントを受信し、対象タスクの `eventStatus` を `processed` にしてメッセージを削除する。
3. API は `eventStatus` を返す。受信・処理の確認は固定 sleep でなく bounded polling とする。
4. 再試行、DLQ、可視性 timeout、重複イベントの冪等性、送信と DB 保存の部分失敗時の回復は未決定。

## エラー挙動

| エラー | 外部挙動 | ログ/状態 |
| --- | --- | --- |
| DynamoDB 未接続 | API は `503`、Worker はエラーを標準エラーへ出力し、再試行は bounded に制御する。 | 認証情報・ファイル内容は出力しない。 |
| S3 未設定/通信失敗 | 添付 API は `503`。成功レスポンスを返さない。 | S3 SDK failure を依存サービスエラーへ変換する。停止中の実 emulator で smoke 検証済み。 |
| SQS 未設定/送受信失敗 | タスク作成は継続し、`eventStatus=failed` を API 応答と一覧に示す。失敗ログを記録する。タスク保存/状態記録自体が失敗した場合は `503`。 | キュー側で受理後に応答が失われた場合の重複イベント/部分成功の保証は未決定。 |
| Worker 処理失敗 | イベントを成功扱いしない。再試行/DLQ は emulator 決定後に仕様化する。 | ログに `taskId` 等の識別子を含め、資格情報を含めない。 |

## 初期化・再起動

- `docker compose up --build -d` は emulator の health check を待ち、`aws-emulator-init` を一回実行して bucket と queue を準備する。
- AWS Emulator はリソース状態を永続化しない。停止/再作成すると object と queue message は失われる。再起動後の `docker compose up --build -d --force-recreate` は per-run credential/CA を更新し、resource initialization と backend/worker の credential reload を行う。
- Emulator port `9297` は Compose network 内のみで公開し、host に port publish しない。Backend は既存の API port `3000` を公開する。

## 検証状態と未決定事項

- F009/F010 の S3/SQS 実連携は [TD-003](../test-design/aws-emulator-f009-f010-test-design.md) / [TR-003](../operations/aws-emulator-f009-f010-test-results.md) に記録する。正常系、Emulator 停止時の外部挙動、Compose 初期化を確認済み。
- CR-002 の新規添付サイズ・Content-Type 検証は [TD-006](../test-design/cr-002-test-design.md) / [TR-006](../operations/cr-002-test-results.md) に記録する。既存添付の将来方針とシグネチャ検証の要否は未決定。
- 将来の再現性向上に向けた AWS Emulator package の exact release 固定方法。現状は公式 Docker guide の `LTS/latest` に準拠。
- S3 と DynamoDB metadata の部分失敗補償/孤立 object 回収基準。
- SQS の retry/DLQ/visibility timeout/idempotency、送信受理後に応答が失われた場合の重複/部分成功保証。
- Emulator は IAM policy fidelity/security testing を提供しない。今回の検証結果を AWS security/fidelity 全般の保証として扱わない。
