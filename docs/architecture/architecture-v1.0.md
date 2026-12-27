# アーキテクチャ仕様 v1.0

- Version: 1.0
- Status: Draft（人間レビュー・承認前）
- 要件: [REQ-001〜REQ-009](../requirements/requirements-v1.0.md)
- 機能: [FUNC-001〜FUNC-010](../specifications/functional-specifications-v1.0.md)
- API: [OpenAPI](./api-specification-v1.0.yaml)
- DB: [DynamoDB 設計](./database-design-v1.0.md)
- AWS: [AWS 連携](./aws-integration-v1.0.md)
- テスト: [TD-002](../test-design/v1.0-test-design.md)

## 構成

| コンポーネント | 技術・責務 | トレーサビリティ |
| --- | --- | --- |
| Frontend | React + TypeScript + Vite。ログイン、タスク一覧/CRUD/検索、入力エラー、添付 UI。 | REQ-001〜REQ-005、FUNC-001〜FUNC-009 |
| Backend API | Node.js 26 + TypeScript + Express。認証、認可、検証、API、DynamoDB/S3/SQS 接続。 | REQ-001〜REQ-006 |
| Worker | Node.js 26 + TypeScript。SQS 互換キューのタスク作成イベントを処理し、DynamoDB に処理状態を記録。 | REQ-006、FUNC-010 |
| DynamoDB Local | AWS 公式ローカル版をデータ永続化に使用。 | REQ-002〜REQ-008 |
| S3 互換サービス | AWS 公式ローカルエミュレーターの利用可否未確認。代替を選定しない。 | REQ-005、FUNC-009 |
| SQS 互換サービス | AWS 公式ローカルエミュレーターの利用可否未確認。代替を選定しない。 | REQ-006、FUNC-010 |

## 通信・セキュリティ境界

- Browser → Backend は同一 Compose ネットワーク上の HTTP API。Cookie は HttpOnly、SameSite=Strict とする。
- API は認証ユーザー ID をサーバー側で決定し、全データ操作に所有者条件を適用する。
- Backend/Worker は AWS SDK v3 と AWS 互換 API を利用し、サービス endpoint を環境変数で注入する。未設定・接続失敗を成功に変換しない。
- 開発用 AWS 認証情報はエミュレーター向けダミー値とし、本番利用しない。
- 既定の seed 資格情報と署名鍵は開発専用であることを明記し、実運用では Secret Manager 等に置換が必要（本 PoC の範囲外）。

## 実行・永続化

- `compose.yaml` に `frontend`、`backend`、`worker`、`dynamodb-local` を定義する。S3/SQS の公式エミュレーターを確認できるまで、それらのサービスを compose に追加したと報告しない。
- Backend は DynamoDB Local の準備状態を確認して必要なテーブルを作成する。
- DynamoDB Local は `.local/dynamodb/` に保存する bind mount を使う。`npm run seed` は環境変数の seed 利用者に固定 UUID のタスク fixture を作成し、再実行時は既存データを変更しない。
- Node.js は各コンテナ内で実行し、ホストへのインストールを要求しない。

## 仕様間リンク

- 機能と REQ の対応: [機能仕様書](../specifications/functional-specifications-v1.0.md)
- API 契約: [OpenAPI](./api-specification-v1.0.yaml)
- キー、インデックス、項目: [DB 設計](./database-design-v1.0.md)
- エミュレーター/依存障害: [AWS 連携](./aws-integration-v1.0.md)
- 検証: [TD-002](../test-design/v1.0-test-design.md)、[TR-002](../operations/phase1-test-results.md)

## 制約・未決定事項

- DynamoDB Local の採用はユーザー指定。AWS 公式資料: [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html)。
- S3/SQS の公式エミュレーターが確認できず、添付・イベント連携のローカル実行と完了判定が未確定。詳細と影響は [AWS 連携仕様](./aws-integration-v1.0.md)を参照。
- 高負荷時の件数上限、ページング、JWT 有効期限の運用値、SQS 再試行/DLQ、S3 削除の部分失敗・孤立オブジェクト対処は本 v1.0 で確定していない。
