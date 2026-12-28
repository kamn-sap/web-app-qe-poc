# アーキテクチャ仕様 v1.0

- Version: 1.0
- Revision: CR-003
- Status: Draft（人間レビュー・承認前）
- 要件: [REQ-001〜REQ-010](../requirements/requirements-v1.0.md)
- 機能: [FUNC-001〜FUNC-011](../specifications/functional-specifications-v1.0.md)
- API: [OpenAPI](./api-specification-v1.0.yaml)
- DB: [DynamoDB 設計](./database-design-v1.0.md)
- AWS: [AWS 連携](./aws-integration-v1.0.md)
- テスト: [TD-002](../test-design/v1.0-test-design.md)、[TD-003](../test-design/aws-emulator-f009-f010-test-design.md)
- CR-001: [変更分析](../requirements/change-analysis-cr-001.md)、[TD-005](../test-design/cr-001-test-design.md)
- CR-003: [変更分析](../requirements/change-analysis-cr-003.md)、[TD-007](../test-design/cr-003-test-design.md)

## 改訂履歴

| Revision | Date | Change |
| --- | --- | --- |
| CR-001 | 2026-12-28 | Frontend/API task priority responsibilities and traceability added. |
| CR-003 | 2026-12-29 | Worker retry/DLQ/idempotency and event-status responsibilities added. |

## 構成

| コンポーネント | 技術・責務 | トレーサビリティ |
| --- | --- | --- |
| Frontend | React + TypeScript + Vite。ログイン、タスク一覧/CRUD/検索・優先度絞り込み、入力エラー、添付 UI。 | REQ-001〜REQ-005、REQ-010、FUNC-001〜FUNC-009、FUNC-011 |
| Backend API | Node.js 26 + TypeScript + Express。認証、認可、検証、API、DynamoDB/S3/SQS 接続。 | REQ-001〜REQ-006、REQ-010 |
| Worker | Node.js 26 + TypeScript。SQS イベントを eventId で冪等に処理し、3回までの受信、retrying/DLQ 状態を DynamoDB に記録。 | REQ-006、FUNC-010 |
| DynamoDB Local | AWS 公式ローカル版をデータ永続化に使用。 | REQ-002〜REQ-008、REQ-010 |
| S3 互換サービス | AWS 公式 AWS Emulator。Bucket `task-attachments` は Compose initialization で作成。 | REQ-005、FUNC-009 |
| SQS 互換サービス | AWS 公式 AWS Emulator。Queue `task-created-events` は Compose initialization で作成。 | REQ-006、FUNC-010 |
| SQS DLQ | AWS 公式 AWS Emulator。Queue `task-created-events-dlq` は14日保持。main queue の redrive policy は maxReceiveCount=3。 | REQ-006、REQ-007、FUNC-010 |

## 通信・セキュリティ境界

- Browser → Backend は同一 Compose ネットワーク上の HTTP API。Cookie は HttpOnly、SameSite=Strict とする。
- API は認証ユーザー ID をサーバー側で決定し、全データ操作に所有者条件を適用する。
- Backend/Worker は AWS SDK v3 と AWS 互換 API を利用し、サービス endpoint を環境変数で注入する。未設定・接続失敗を成功に変換しない。
- AWS Emulator が発行する per-run 認証情報と CA を Compose 内で渡し、SigV4 と TLS hostname verification を有効に保つ。Telemetry は無効化する。
- 既定の seed 資格情報と署名鍵は開発専用であることを明記し、実運用では Secret Manager 等に置換が必要（本 PoC の範囲外）。

## 実行・永続化

- `compose.yaml` に `frontend`、`backend`、`worker`、`dynamodb-local`、`aws-emulator` と一回限りの `aws-emulator-init` を定義する。
- Backend は DynamoDB Local の準備状態を確認して必要なテーブルを作成する。
- DynamoDB Local は `.local/dynamodb/` に保存する bind mount を使う。`npm run seed` は環境変数の seed 利用者に固定 UUID のタスク fixture を作成し、再実行時は既存データを変更しない。
- Node.js は各コンテナ内で実行し、ホストへのインストールを要求しない。

## 仕様間リンク

- 機能と REQ の対応: [機能仕様書](../specifications/functional-specifications-v1.0.md)
- CR-001 の機能・API・互換性: [機能仕様書 FUNC-011](../specifications/functional-specifications-v1.0.md)、[変更分析](../requirements/change-analysis-cr-001.md)
- API 契約: [OpenAPI](./api-specification-v1.0.yaml)
- キー、インデックス、項目: [DB 設計](./database-design-v1.0.md)
- エミュレーター/依存障害: [AWS 連携](./aws-integration-v1.0.md)
- 検証: [TD-002](../test-design/v1.0-test-design.md)、[TD-003](../test-design/aws-emulator-f009-f010-test-design.md)、[TR-002](../operations/phase1-test-results.md)、[TR-003](../operations/aws-emulator-f009-f010-test-results.md)
- CR-001 検証: [TD-005](../test-design/cr-001-test-design.md)、[TR-005](../operations/cr-001-test-results.md)
- CR-003 検証: [TD-007](../test-design/cr-003-test-design.md)、[TR-007](../operations/cr-003-test-results.md)

## 制約・未決定事項

- DynamoDB Local の採用はユーザー指定。AWS 公式資料: [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html)。
- S3/SQS 実連携と CR-003 の retry/DLQ/idempotency は AWS Emulator で検証する。S3/DynamoDB 部分失敗補償と Emulator package release pinning は未決定。[AWS 連携仕様](./aws-integration-v1.0.md)を参照。
- 高負荷時の件数上限、ページング、JWT 有効期限の運用値、S3 削除の部分失敗・孤立オブジェクト対処は本 v1.0 で確定していない。
