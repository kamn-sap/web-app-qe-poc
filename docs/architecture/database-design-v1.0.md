# DynamoDB データベース設計 v1.0

- Version: 1.0
- Status: Draft（人間レビュー・承認前）
- 要件: REQ-002〜REQ-008
- 機能: FUNC-003〜FUNC-010
- アーキテクチャ: [architecture-v1.0.md](./architecture-v1.0.md)
- API: [api-specification-v1.0.yaml](./api-specification-v1.0.yaml)
- AWS 連携: [aws-integration-v1.0.md](./aws-integration-v1.0.md)

## テーブル

| 項目 | 定義 |
| --- | --- |
| テーブル名 | `TaskApp` |
| パーティションキー | `PK` (String) |
| ソートキー | `SK` (String) |
| GSI | なし。全アクセスは認証ユーザーのパーティションを Query し、他ユーザーのデータを横断しない。タスク ID による操作は `PK` と `SK` の両方を所有者由来で指定する。 |
| ローカル永続化 | DynamoDB Local の `-sharedDb` と `.local/dynamodb/` bind mount。 |

GSI を要しない理由: v1.0 の検索はユーザーのタスク一覧を取得後、アプリケーションでタイトル・説明の部分一致検索を行う。タスク ID 参照は所有者キーがわかっているため基底テーブルの Get/Update/Delete で行う。並び順は v1.0 で定義しない。

## 項目形式

### タスク (PK=`USER#<userId>`, SK=`TASK#<taskId>`)

| 属性 | 型 | 説明 |
| --- | --- | --- |
| `PK` | String | 利用者パーティション |
| `SK` | String | `TASK#` + UUID |
| `entityType` | String | `TASK` |
| `taskId` | String | UUID |
| `ownerId` | String | 認証利用者 ID |
| `title` | String | 1〜120 Unicode コードポイント |
| `description` | String | 任意、最大2,000 Unicode コードポイント |
| `createdAt` | String | ISO 8601 UTC |
| `updatedAt` | String | ISO 8601 UTC |
| `eventStatus` | String | `pending` / `processed` / `failed` |
| `attachments` | List<Map> | S3 key、添付 ID、元ファイル名、サイズ、Content-Type、登録日時。実体は AWS Emulator の S3 `task-attachments` bucket に保存する。 |

### Seed 利用자

認証設定は environment variables で与える。利用者プロフィールを DynamoDB に保存しない。`ownerId` は固定された seed 利用者 ID から得る。seed スクリプトは固定 UUID のテスト用タスクを一件作成し、再実行時は既存 fixture を変更しない。SQS 未構成時は fixture の `eventStatus` を `failed` にする。複数ユーザー認証・ユーザー登録は v1.0 の範囲外。

## アクセスパターン

| 操作 | DynamoDB 操作 | 認可 |
| --- | --- | --- |
| 自分の一覧 | `Query PK=USER#<authenticatedUserId>`, `begins_with(SK, TASK#)` | 認証主体の PK のみ |
| 自分のタスク参照/更新/削除 | `GetItem` / 条件付き `UpdateItem` / `DeleteItem` を同じ PK と SK で実行 | PK は認証主体、他者・不在は同じ `404` |
| 作成イベントの状態 | タスク item の `eventStatus` 更新/読み込み | 所有者 PK を使用 |

## 保持・障害

- DynamoDB 例外は API のエラー応答へ変換し、リクエスト成功を返さない。
- 添付の実体は AWS Emulator の S3 に、metadata と object key は DynamoDB に置く。S3 object と metadata の部分失敗に対する確定した補償処理はない。
- Seed は開発・テスト環境に限定し、既定で本番用データを生成しない。
