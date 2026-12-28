# DynamoDB データベース設計 v1.0

- Version: 1.0
- Revision: CR-003
- Status: Draft（人間レビュー・承認前）
- 要件: REQ-002〜REQ-010
- 機能: FUNC-003〜FUNC-011
- アーキテクチャ: [architecture-v1.0.md](./architecture-v1.0.md)
- API: [api-specification-v1.0.yaml](./api-specification-v1.0.yaml)
- AWS 連携: [aws-integration-v1.0.md](./aws-integration-v1.0.md)
- Change analysis: [CR-001](../requirements/change-analysis-cr-001.md)
- Test design: [TD-005](../test-design/cr-001-test-design.md)
- CR-002 analysis/design: [CR-002](../requirements/change-analysis-cr-002.md)、[TD-006](../test-design/cr-002-test-design.md)
- CR-003 analysis/design: [CR-003](../requirements/change-analysis-cr-003.md)、[TD-007](../test-design/cr-003-test-design.md)

## 改訂履歴

| Revision | Date | Change |
| --- | --- | --- |
| CR-001 | 2026-12-28 | Task priority attribute and legacy-item compatibility policy added. |
| CR-002 | 2026-12-28 | Attachment metadata shape unchanged; new-upload constraints and existing-record treatment documented. |
| CR-003 | 2026-12-29 | Add event idempotency key history and retry/DLQ event statuses to task item. |

## テーブル

| 項目 | 定義 |
| --- | --- |
| テーブル名 | `TaskApp` |
| パーティションキー | `PK` (String) |
| ソートキー | `SK` (String) |
| GSI | なし。全アクセスは認証ユーザーのパーティションを Query し、他ユーザーのデータを横断しない。タスク ID による操作は `PK` と `SK` の両方を所有者由来で指定する。 |
| ローカル永続化 | DynamoDB Local の `-sharedDb` と `.local/dynamodb/` bind mount。 |

GSI を要しない理由: v1.0 のテキスト検索と CR-001 の優先度絞り込みは、ユーザーのタスク一覧を取得後、アプリケーションで適用する。タスク ID 参照は所有者キーがわかっているため基底テーブルの Get/Update/Delete で行う。

CR-001 でも GSI は追加しない。priority と既存のテキスト検索は、認証主体の `PK` を Query で取得したタスクに対しアプリケーションで AND 条件の絞り込みを行う。priority を使った並べ替えは行わない。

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
| `priority` | String | New items: `high` / `medium` / `low`; omitted input is stored as `medium`. Legacy items may not have this attribute and are interpreted as `medium`. |
| `eventId` | String | Unique identifier for the task-created event in SQS. |
| `processedEventIds` | List<String> | Event IDs recorded as processed using a conditional update; duplicate delivery does not append another copy. |
| `createdAt` | String | ISO 8601 UTC |
| `updatedAt` | String | ISO 8601 UTC |
| `eventStatus` | String | `pending` / `retrying` / `processed` / `dlq` / `failed` |
| `attachments` | List<Map> | S3 key、添付 ID、元ファイル名、サイズ、Content-Type、登録日時。実体は AWS Emulator の S3 `task-attachments` bucket に保存する。 |

### Seed 利用자

認証設定は environment variables で与える。利用者プロフィールを DynamoDB に保存しない。`ownerId` は固定された seed 利用者 ID から得る。seed スクリプトは固定 UUID のテスト用タスクを一件作成し、再実行時は既存 fixture を変更しない。SQS 未構成時は fixture の `eventStatus` を `failed` にする。複数ユーザー認証・ユーザー登録は v1.0 の範囲外。

## アクセスパターン

| 操作 | DynamoDB 操作 | 認可 |
| --- | --- | --- |
| 自分の一覧 | `Query PK=USER#<authenticatedUserId>`, `begins_with(SK, TASK#)` | 認証主体の PK のみ |
| 自分のタスク参照/更新/削除 | `GetItem` / 条件付き `UpdateItem` / `DeleteItem` を同じ PK と SK で実行 | PK は認証主体、他者・不在は同じ `404` |
| 作成イベントの状態 | タスク item の `eventStatus` 更新/読み込み | 所有者 PK を使用 |
| 作成イベントの冪等性 | 条件付き `UpdateItem` で `eventId` を `processedEventIds` に追加 | `ownerId`、task `eventId` を条件に含め、同一IDは1度だけ追加 |
| 優先度別一覧 | 認証主体 `PK` の Query 後、priority をアプリケーションで絞り込む | 他ユーザーの項目は Query 範囲に入らない。欠落属性は `medium` として比較 |

## CR-001 既存データ互換・移行方針

- 既存テーブルへの一括更新、テーブル再作成、item backfill は行わない。
- 読み取り時に `priority` がない task は `medium` として扱う。API 応答と UI 表示も `medium` を返し、medium filter に含める。
- 新規 task は必ず priority 属性を保存する。既存 task のタイトル・説明だけを編集した場合は、属性欠落のままでも正常に扱う。利用者が priority を明示して編集した場合はその値を保存する。
- この方針により v1.0 item の後方互換を保ち、データ移行作業を必要としない。

## CR-002 添付メタデータ互換

- Attachment metadata の属性・保存形式は変更しない。新規アップロードのみ5 MiB以下かつ指定された4種の Content-Type に制限する。
- 既存 item の S3 object と DynamoDB metadata は CR-002 では移行・書換えしない。既存添付の一覧、取得、削除には新規アップロード制限を遡及適用しない。
- 既存添付が新しい上限または Content-Type 条件に適合しない場合の恒久的な取り扱いは未決定事項であり、[CR-002](../requirements/change-analysis-cr-002.md) を参照。

## CR-003 イベント冪等性・状態

- 新規タスク item は `eventId` と空の `processedEventIds` を保持する。イベントメッセージは同じ `eventId` を含む。
- Worker の成功更新は task `eventId` と `processedEventIds` 未登録を条件にし、`eventStatus=processed` と ID 追加を一度の DynamoDB `UpdateItem` で行う。条件不成立かつ ID が既処理なら重複として扱い、再更新せず message を ack する。
- `eventStatus` は `pending`（初期）、`retrying`（1・2回目失敗）、`processed`（成功）、`dlq`（3回目失敗）、`failed`（enqueue 失敗）。`processing` は保存しない。
- `retrying` / `dlq` 更新は owner、task `eventId`、非 terminal 状態を条件にし、既存の `processed` 状態を上書きしない。
- 既存 task item に `eventId` がない場合の backfill は行わない。この変更以後、新規に送信するイベントは event ID を必須とする。旧形式の未処理 queue message は条件付き更新を満たさず retry/DLQ 対象となる。Emulator の queue は process restart で消去されるが、既存環境の queue migration は未実施。

## 保持・障害

- DynamoDB 例外は API のエラー応答へ変換し、リクエスト成功を返さない。
- 添付の実体は AWS Emulator の S3 に、metadata と object key は DynamoDB に置く。S3 object と metadata の部分失敗に対する確定した補償処理はない。
- Seed は開発・テスト環境に限定し、既定で本番用データを生成しない。
