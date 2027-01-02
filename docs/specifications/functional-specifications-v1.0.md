# 機能仕様書 v1.0

- バージョン: 1.0
- 改訂: CR-003
- 状態: 下書き（人間レビュー・承認前。FUNC-009/010 の実連携は [TR-003](../operations/aws-emulator-f009-f010-test-results.md) で検証済み）
- 関連要件: [REQ-001〜REQ-010](../requirements/requirements-v1.0.md)
- API: [OpenAPI 1.1.0（v1.0 baseline revision）](../architecture/api-specification-v1.0.yaml)
- データ: [DynamoDB 設計 v1.0](../architecture/database-design-v1.0.md)
- AWS 連携: [AWS 連携仕様 v1.0](../architecture/aws-integration-v1.0.md)
- テスト設計: [TD-002](../test-design/v1.0-test-design.md)、[TD-003](../test-design/aws-emulator-f009-f010-test-design.md)、[TD-005](../test-design/cr-001-test-design.md)
- CR-002 分析・テスト設計: [CR-002](../requirements/change-analysis-cr-002.md)、[TD-006](../test-design/cr-002-test-design.md)
- CR-003 分析・テスト設計: [CR-003](../requirements/change-analysis-cr-003.md)、[TD-007](../test-design/cr-003-test-design.md)

## 改訂履歴

| 改訂 | 日付 | 変更内容 |
| --- | --- | --- |
| CR-001 | 2026-12-28 | `FUNC-011` タスク優先度、単一フィルター、既存データ互換を追加。 |
| CR-002 | 2026-12-28 | `FUNC-009` 新規添付を最大5 MiB・指定4 Content-Type に制限。 |
| CR-003 | 2026-12-29 | `FUNC-010` にSQS再試行・DLQ・eventId冪等性と状態遷移を追加。 |
| CR-011 | 2027-01-02 | `FUNC-003` に作成日時の昇順・降順指定と既存レコードの epoch 0 互換を追加。 |

## 機能一覧

| 機能 ID | 機能 | 関連要件 |
| --- | --- | --- |
| FUNC-001 | F001 ログイン | REQ-001 |
| FUNC-002 | F002 ログアウト | REQ-001 |
| FUNC-003 | F003 タスク一覧 | REQ-002、REQ-003、REQ-010 |
| FUNC-004 | F004 タスク登録 | REQ-002、REQ-004、REQ-006、REQ-010 |
| FUNC-005 | F005 タスク編集 | REQ-002、REQ-004、REQ-010 |
| FUNC-006 | F006 タスク削除 | REQ-002、REQ-005 |
| FUNC-007 | F007 タスク検索・優先度絞り込み | REQ-003、REQ-010 |
| FUNC-008 | F008 入力検証 | REQ-004、REQ-010 |
| FUNC-009 | F009 ファイル添付 | REQ-005 |
| FUNC-010 | F010 非同期イベント | REQ-006 |
| FUNC-011 | F003/F004/F005 タスク優先度 | REQ-003、REQ-004、REQ-010 |

## 共通仕様

- ログイン済み API は HttpOnly Cookie の認証情報を要求する。利用者 ID はクライアント入力を信頼せず、認証済み主体から得る。
- タスク、添付、処理状態は所有者でスコープする。他利用者のリソースが存在することを示す詳細を返さない。
- タイトルは1〜120文字、説明は省略可能で最大2,000文字。文字数は Unicode コードポイント数で判定する。
- JSON API のエラーは成功形に偽装せず、HTTP ステータスと機械可読コードを返す。DynamoDB/S3 の未設定・障害は `503` とする。タスク登録はタスク保存とイベント送信を別々に示し、イベント送信に失敗しても保存済みタスクは `201` と `eventStatus=failed` で明示する。
- 未認証は `401`、所有権のない/存在しない ID は `404`、入力エラーは `400`。競合など追加ケースは API 定義の範囲で返す。
- タスク作成時の task 保存と SQS enqueue の原子性、送信受理後に応答が失われた場合の回復保証は未決定事項であり、[AWS 連携仕様](../architecture/aws-integration-v1.0.md)に従う。Worker 処理中の retry / DLQ / `eventId` 冪等性は `FUNC-010` に従う。

## 機能仕様

### FUNC-001 — F001 ログイン

- 関連要件: `REQ-001`。品質観点: `QV-021`、`QV-026`。
- アクター・事前条件: 未認証利用者。seed 済み資格情報が環境変数で構成されている。
- 入力: username、password。
- 正常系: `POST /api/auth/login` で資格情報を照合し、成功時は HttpOnly、SameSite=Strict の認証 Cookie を設定する。
- 異常系: 必須項目欠落は `400`、資格情報が無効なら `401`。資格情報をレスポンスやログに含めない。
- API / データ: [OpenAPI](../architecture/api-specification-v1.0.yaml)、JWT はアプリケーション署名鍵を使用する。
- 受入条件: 有効な認証のみセッションが成立し、認証失敗では保護 API が使用できない。

### FUNC-002 — F002 ログアウト

- 関連要件: `REQ-001`。品質観点: `QV-021`。
- 事前条件: 認証 Cookie がある。
- 入力: `POST /api/auth/logout`。
- 正常系: 認証 Cookie を失効させ、後続の保護 API を未認証として扱う。
- API: Cookie 削除後 `204`。
- 受入条件: ログアウト後の同一クライアントから認証済み API が使えない。

### FUNC-003 — F003 タスク一覧

- 関連要件: `REQ-002`、`REQ-003`、`REQ-010`。品質観点: `QV-001`、`QV-021`。
- 事前条件: 認証済み。
- 入力: `GET /api/tasks?sort=asc|desc&search=<query>&priority=<value>`。
- 正常系: `GET /api/tasks` は認証主体のタスク一覧を返す。`priority` が指定された場合は指定値で絞り込む。`sort` は作成日時の昇順（`asc`）または降順（`desc`）を指定し、省略時は `desc` とする。`search`、`priority`、`sort` は同時指定でき、検索・優先度は AND で絞り込んだ後に作成日時順へ並べる。
- 後方互換・欠落属性: 保存時の `createdAt` は必須とする。保存時に値が欠落するレガシー record は読み取り時に `1970-01-01T00:00:00.000Z`（epoch 0）として扱い、レスポンスにも補って返す。欠落値は `asc` の先頭、`desc` の末尾とする。有効な日付文字列でないレガシー値も比較時に epoch 0 とする。優先度によるソートは行わない。
- 異常系: 未認証は `401`。他利用者の項目は結果に含まれない。
- 不正入力: `sort` が `asc` / `desc` 以外、または複数指定の場合は `400` とする。
- データ: `USER#<userId>` パーティションのみを Query する。

### FUNC-004 — F004 タスク登録

- 関連要件: `REQ-002`、`REQ-004`、`REQ-006`、`REQ-010`。品質観点: `QV-002`、`QV-008`、`QV-022`。
- 事前条件: 認証済み、入力が検証済み。
- 正常系: `POST /api/tasks` はタスクを所有者に結び付けて保存し、一意な `eventId` を含む作成イベントを SQS 互換キューへ送る。priority 省略時は `medium` を保存する。イベント処理状態は `pending` から始まり、ワーカー処理後 `processed` となる。
- 異常系: 入力エラーは `400`。イベント送信が失敗した場合はタスクを保存した上で `eventStatus=failed` を明示し、失敗をログに記録する。タスク保存または状態更新自体が失敗した場合は依存サービスエラーを返す。送信結果が不確定な場合の重複・部分成功保証は未確定である。
- 受入条件: 保存されたタスクの所有者が認証主体であり、イベント状態を取得できる。

### FUNC-005 — F005 タスク編集

- 関連要件: `REQ-002`、`REQ-004`、`REQ-010`。品質観点: `QV-002`、`QV-021`、`QV-022`。
- 事前条件: 認証済み、自分のタスク ID。
- 正常系: `PATCH /api/tasks/{taskId}` は指定されたタイトル・説明・priority を検証し更新する。省略された項目は変更しない。
- 異常系: 入力エラー `400`、未認証 `401`、他者/不在 ID `404`。
- 受入条件: 所有者のタスクだけが更新され、成功レスポンスと永続状態が一致する。

### FUNC-006 — F006 タスク削除

- 関連要件: `REQ-002`、`REQ-005`。品質観点: `QV-002`、`QV-021`、`QV-022`。
- 事前条件: 認証済み、自分のタスク ID。
- 正常系: `DELETE /api/tasks/{taskId}` は、添付があれば S3 object を削除してから DynamoDB のタスクを削除する。
- 異常系: 未認証 `401`、他者/不在 ID `404`。依存サービスエラーは明示する。
- 受入条件: 他利用者データを変更せず、S3/DynamoDB 障害は成功として返さない。S3 object の一部削除後に後続削除が失敗する部分成功の回復保証は未決定。

### FUNC-007 — F007 タスク検索

- 関連要件: `REQ-003`、`REQ-010`。品質観点: `QV-002`、`QV-021`。
- 事前条件: 認証済み。
- 入力: `GET /api/tasks?search=<query>`。空/未指定は全件一覧。既存の `search` パラメータ名を維持する。
- 正常系: タイトルまたは説明に対する大文字小文字を区別しない部分一致。対象は認証主体のタスクのみ。
- 受入条件: 一致項目だけが返り、別利用者のタスクが混入しない。

### FUNC-011 — タスク優先度

- 関連要件: `REQ-003`、`REQ-004`、`REQ-010`。品質観点: `QV-001`、`QV-002`、`QV-012`、`QV-021`、`QV-022`、`QV-031`。
- 入力・値: `high`、`medium`、`low` のいずれか。登録フォームは `medium` を初期選択とし、API で省略された場合も `medium` とする。編集フォームは現在値を選択する。
- 正常系: 登録・編集で選択された値を DynamoDB に保存し、API 応答およびタスク一覧に表示する。`GET /api/tasks?priority=<value>` は指定 priority に一致する所有者タスクを返す。`priority` 省略時は全優先度を返す。画面の `all` 選択は `priority` を送らず、他の選択・検索条件を解除しない。`search` と `priority` を同時に指定した場合は両条件を満たす結果を返す (AND)。
- 異常系: 作成・編集 API の priority が3値以外または文字列以外の場合は `400` とし、保存状態を変更しない。未知の query priority および複数値指定も `400` とする。
- 後方互換・移行: DynamoDB item に priority がない場合は `medium` として読み取り、レスポンス、一覧表示、フィルターに適用する。既存テーブルへの一括書き込み migration は行わない。新規 item には値を保存し、既存 item は priority を明示的に編集した場合に保存する。priority 以外の編集では属性欠落を許容し、応答上は `medium` とする。
- 絞り込み・順序: UI は `all` / `high` / `medium` / `low` の単一選択。優先度順、複数選択、範囲指定は本 CR の対象外。既存の一覧順を変更しない。
- 認可: 優先度条件は既存の認証主体の一覧にのみ適用する。未認証は `401`、他ユーザーのタスクを結果に含めない。
- 受入条件: 新旧タスクが有効な優先度として返り、テキスト検索と優先度絞り込みの組み合わせを含めて画面/API/永続状態が一致する。

### FUNC-008 — F008 入力検証

- 関連要件: `REQ-004`、`REQ-010`。品質観点: `QV-002`、`QV-012`、`QV-022`。
- 対象: 作成・更新 API と画面入力。
- 規則: title は文字列、trim 後1〜120 Unicode コードポイント。description は文字列または省略、最大2,000 Unicode コードポイント。空文字の description は空文字として許容する。
- 異常系: 規則違反を保存せず、項目別のエラーを表示する。
- 受入条件: UI/API の双方で同じ境界を拒否・受理する。

### FUNC-009 — F009 ファイル添付

- 関連要件: `REQ-005`。品質観点: `QV-008`、`QV-019`、`QV-021`、`QV-022`。
- 事前条件: 認証済みで自分のタスクを指定。新規アップロードは5 MiB 以下で、multipart の Content-Type が `image/png`、`image/jpeg`、`application/pdf`、`text/plain` のいずれか。
- 正常系: 添付を S3 互換ストレージへ保存し、所有者・タスクに紐づくメタデータを返す。取得は認可後にストリームする。削除は添付と関連オブジェクトを削除する。
- 異常系: 5 MiB 超過または許可されていない multipart Content-Type は `400`。他者/不在のタスクまたは添付は `404`、S3 不通/未構成は `503`。
- Content-Type 検証: Backend は multipart part に申告された Content-Type を許可リストと照合する。ファイル内容のシグネチャ照合はこの変更では行わない。Content-Type 偽装対策の必要性は CR-002 の未決定事項。
- 既存添付との整合: この変更は既存 S3 object / DynamoDB metadata を移行・書換えせず、ダウンロード・削除では新規アップロード制限を再適用しない。5 MiB 超または許可リスト外の既存添付を今後どう扱うかは未決定であり、[CR-002](../requirements/change-analysis-cr-002.md) に記録する。
- 実装・検証: AWS Emulator の S3 bucket `task-attachments` を使用する。upload/download/delete の実連携、許可 Content-Type、5 MiB 境界、非許可 Content-Type、Emulator 停止時の `503` を `TD-006` / `TR-006` で検証する。
- 未決定: S3 object 操作と DynamoDB metadata 操作の部分失敗時の補償・回復条件。

### FUNC-010 — F010 非同期イベント

- 関連要件: `REQ-006`、環境初期化は `REQ-007`。品質観点: `QV-008`、`QV-017`、`QV-019`、`QV-020`、`QV-022`、`QV-029`、`QV-031`。
- 正常系: タスク作成時に一意な `eventId`、`taskId`、`ownerId` を含むイベントを `task-created-events` へ送信する。ワーカーは成功時に task item の `processedEventIds` へ `eventId` を条件付きで一度だけ追加し、`eventStatus=processed` を記録してメッセージを削除する。`GET /api/tasks/{taskId}/events` で状態を参照する。
- 再試行: SQS queue の `VisibilityTimeout` は10秒、`maxReceiveCount=3`（初回配信を含む）。1回目または2回目の処理失敗時は `eventStatus=retrying` を記録し、メッセージを削除しない。可視性 timeout 後に SQS が再配信する。段階的 backoff は行わない。
- DLQ: 3回目の処理失敗時は `eventStatus=dlq` を記録して処理失敗を返し、メッセージを削除しない。SQS redrive policy が `task-created-events-dlq` へ移動し、DLQ の保持期間は14日（1209600秒）。DLQ consumer、手動 replay API は本変更の対象外。
- 冪等性: message body の `eventId` をキーとする。DynamoDB 条件付き更新で `processedEventIds` に未登録の場合だけ成功状態・IDを記録する。同じ `eventId` が再配信された場合、再度状態を変更せずメッセージを削除する。冪等性状態は task item に保存し、別テーブルを作成しない。
- 状態遷移図:

```mermaid
stateDiagram-v2
    [*] --> pending: task保存・enqueue成功
    pending --> processed: 初回成功
    pending --> retrying: 1回目失敗
    retrying --> processed: retry中に成功（2・3回目）
    retrying --> retrying: 2回目失敗
    retrying --> dlq: 3回目失敗・redrive待ち
    pending --> failed: enqueue失敗
    processed --> processed: 重複eventIdを無変更でack
    dlq --> dlq: terminal
    failed --> failed: enqueue失敗はworker再試行対象外
```

- 異常系: enqueue 自体が失敗した場合、タスク保存は維持して API `201` を返し、`eventStatus=failed` とする（既存契約）。`failed` は queue への enqueue 失敗専用で、worker 処理失敗には使用しない。状態 API はこの値で enqueue 失敗を通知する。
- 残存リスク: 3回目に `eventStatus=dlq` の DynamoDB 更新が失敗しても SQS は message を redrive できるため、DLQ 内 message と API 上の `retrying` が不一致になり得る。補正 consumer は本変更では追加しない。送信受理後に応答が失われたケース、task 削除後のイベント回復、DLQ replay は未決定/対象外。
- 実装・検証: AWS Emulator の SQS main queue / DLQ を `aws-emulator-init` が作成する。実連携・retry status・DLQ redrive は `TD-007` / `TR-007` で検証し、E2E は通常の実キュー処理と status 表示を確認する。
- 受入条件: 正常処理は `processed`、処理失敗1・2回目は `retrying`、3回目失敗は `dlq` として API から確認できる。enqueue 失敗は `failed` のままとし、重複 `eventId` で状態を後退・二重記録しない。
