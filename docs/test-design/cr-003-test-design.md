# テスト設計

- 設計 ID: `TD-007`
- 変更要求: `CR-003`
- 状態: 草案
- 基準: `dc1b76a4bcfedec2cffdc30fb0cdaa940de46df1`
- 関連要件: `REQ-006` (主対象)、`REQ-002`、`REQ-007`
- 関連機能: `FUNC-004`、`FUNC-010`
- 品質観点: `QV-008`、`QV-017`、`QV-019`、`QV-020`、`QV-022`、`QV-029`、`QV-031`
- 変更分析: [CR-003](../requirements/change-analysis-cr-003.md)
- 仕様: [要件](../requirements/requirements-v1.0.md)、[機能仕様](../specifications/functional-specifications-v1.0.md)、[API](../architecture/api-specification-v1.0.yaml)、[AWS 連携](../architecture/aws-integration-v1.0.md)、[データベース設計](../architecture/database-design-v1.0.md)

## 範囲と方針

- 品質観点の根拠:
  - `QV-017`: 正常処理と重複配信で、予期しない状態遷移なく仕様どおりの状態になることを確認する。
  - `QV-019`: 一時的な worker 障害を再試行し、繰り返す障害を SQS redrive で隔離することを確認する。
  - `QV-020`: 終端メッセージを DLQ と合意済みタスク状態から識別できることを確認する。再処理ツールがあるとは前提にしない。
  - `QV-008`: 設定済み AWS Emulator で、実際の SQS queue redrive 契約と DLQ 到達を検証する。
  - `QV-022`: 状態保存が所有者の範囲に限定され、冪等性により完了状態が後退しないことを確認する。
  - `QV-029`: 仕様、API 状態、ログ、テスト、実行証跡が同じイベント結果を示すことを確認する。
  - `QV-031`: worker レベルの決定的な障害注入と期限付きポーリングを使う。本番コードに障害注入用 hook を追加しない。
- 対象範囲: 通常のイベント処理、一時障害後の再試行成功、受信回数超過後の DLQ 移動、重複配信、状態/API のシリアライズ、Compose queue 初期化、既存回帰。
- 対象外: タスクイベントの transactional outbox、送信受理後に応答を失った場合の回復、手動 DLQ 再処理・保持運用、別途承認されない限り emulator 契約を超える本番 AWS の保証。
- テスト層:
  - Backend Vitest: 本番 entrypoint から分離したテスト専用の障害注入機構による決定的 worker 動作、保存・冪等性、状態シリアライズ。
  - Backend/SQS 結合テスト: 必要な redrive API が対応されている場合、設定済み AWS Emulator を使って queue redrive policy と実際の DLQ 到達を確認する。
  - Playwright E2E: タスクを作成し、一覧とイベント状態 API で通常の `processed` 状態を確認する。失敗状態の表示は E2E で障害注入せず、Vitest の API テストで確認する。
  - 回帰: 既存の backend テストと E2E ケース `TC-018`–`TC-039`。
- 環境とテストデータの分離: 一意なタスク ID と専用テスト queue/DLQ、または分離した Compose 環境を使用する。共有 DynamoDB データ/volume は削除しない。明示的な期限で状態をポーリングし、固定 sleep を assertion に使わない。
- 承認済み再試行方針: SQS `maxReceiveCount=3` (初回配信と再試行 2 回)、`VisibilityTimeout=10` 秒、段階的な backoff なし。
- 承認済み queue: main queue は `task-created-events`、`MessageRetentionPeriod=1209600` 秒 (14 日) の DLQ は `task-created-events-dlq`。
- 承認済み冪等性: message body に `eventId` を含める。処理済み event ID をタスクアイテムに保存し、DynamoDB conditional update で状態変更を保護する。別の冪等性テーブルは作成しない。
- 承認済み状態: `pending`、`retrying`、`processed`、`dlq`、`failed`。任意の `processing` は使わない。enqueue 失敗は `failed` のまま `201` を返す。worker の 1・2 回目の失敗では `retrying`、3 回目の失敗ではメッセージを未確認のままにする前に `dlq` を書き込み、SQS redrive に委ねる。
- 障害注入: Vitest 専用の worker runner/fake SQS、または依存先注入を使う。本番用の障害 hook は追加しない。E2E では実 queue での成功と状態のみを確認する。
- 残る境界ケース: 3 回目の試行で `eventStatus=dlq` の書き込みに失敗した場合、タスク状態が `retrying` のままでも SQS がメッセージを DLQ に移動する可能性がある。修復機構は対象外。
- 収集する証跡: queue 属性と redrive policy、配信/受信回数、最終的な DLQ メッセージ、DynamoDB アイテムと API 状態の前後、重複配信結果、正確なテストコマンド、commit SHA、失敗と修正を `TR-007` に記録する。

## テスト条件

| 条件 | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | リスク / 根拠 |
| --- | --- | --- | --- |
| 初期化された main queue が `task-created-events-dlq` を宛先とする redrive policy と `maxReceiveCount=3`、`VisibilityTimeout=10` を持ち、DLQ の保持期間が 14 日である | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-031` | アプリケーション内だけの再試行シミュレーションではなく、インフラ設定によって終端メッセージが隔離されることを確認する。 |
| 有効なイベントが初回配信で成功する | `REQ-006` | `QV-017`, `QV-008` | 確立済みの通常イベントフローと API 状態を保護する。 |
| 初回配信の一時障害が `retrying` として観測され、2 回目の試行が成功する | `REQ-006` | `QV-017`, `QV-019`, `QV-031` | 本番障害 hook を追加せず、自動再試行と観測可能な中間状態を確認する。 |
| 3 回の受信すべてで失敗すると `dlq` になり、SQS がメッセージを DLQ に移動する | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-020` | redrive 設定、DLQ の欠落、回数設定の誤りを検出する。 |
| 処理中または成功後に重複配信される | `REQ-006` | `QV-017`, `QV-022` | イベント効果が重複せず、成功状態が後退しないことを確認する。 |
| タスク状態 endpoint と一覧が承認済みの遷移を報告し、更新が所有者の範囲に限定される | `REQ-002`, `REQ-006` | `QV-002`, `QV-022`, `QV-029` | 終端処理も含め、状態を一貫して観測できることを確認する。 |
| 既存のタスク作成、queue 利用不可時の動作、TC-018–039 | `REQ-001`–`REQ-010` | `QV-017`, `QV-022`, `QV-029`, `QV-031` | 既存動作を保護し、状態契約の更新で利用側が壊れないことを確認する。 |

## テストケース

| テスト ID | 設計 (`TD-*`) | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | 層 | 優先度 |
| --- | --- | --- | --- | --- | --- |
| `TC-040` | `TD-007` | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-031` | Backend Vitest + SQS integration | 高 |
| `TC-041` | `TD-007` | `REQ-006` | `QV-017`, `QV-019`, `QV-031` | Backend Vitest | 高 |
| `TC-042` | `TD-007` | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-020` | SQS integration | 高 |
| `TC-043` | `TD-007` | `REQ-002`, `REQ-006` | `QV-017`, `QV-022` | Backend Vitest | 高 |
| `TC-044` | `TD-007` | `REQ-006` | `QV-002`, `QV-017`, `QV-029`, `QV-031` | E2E/Playwright | 高 |
| `TC-045` | `TD-007` | `REQ-001`–`REQ-010` | `QV-017`, `QV-022`, `QV-029`, `QV-031` | Backend Vitest + E2E | 高 |

### `TC-040` — Main queue と DLQ の設定

- 前提条件とデータ: 承認済み方針に従い `task-created-events` と `task-created-events-dlq` を初期化した分離 Compose 環境。
- 手順:
  1. main queue の属性を取得する。
  2. DLQ の属性を取得する。
- 期待結果 (`CR-003-AC-003` に基づく): main queue 属性は `maxReceiveCount=3`、`VisibilityTimeout=10` と一致し、redrive 先は `task-created-events-dlq`、DLQ の保持期間は `MessageRetentionPeriod=1209600` である。
- クリーンアップ: 共有リソースを変更せず、分離 Compose project を使用する。
- 証跡: 取得した SQS queue 属性と redrive policy。

### `TC-041` — 一時障害後の再試行成功

- 前提条件とデータ: 一意なタスクと決定的な Vitest 専用 worker runner。受信 1 回目で障害を注入し、2 回目で成功させる。注入機構を本番コードに含めない。
- 手順:
  1. イベントを配信し、処理障害を 1 回注入する。
  2. `retrying` を観測し、期限付き test runner で次の配信を実行する。
  3. 次の処理試行を成功させ、保存された状態を確認する。
- 期待結果 (`CR-003-AC-002` に基づく): 初回失敗で保存値/API 状態が `retrying` に変わる。2 回目の試行では保存値/API 状態が `processed` となり、状態の書き込み成功後にのみメッセージが確認応答される。
- クリーンアップ: テストタスクと分離された fake/queue 状態だけを削除する。
- 証跡: 試行回数/順序、API と DynamoDB の状態遷移、worker テスト出力。

### `TC-042` — 再試行上限後の DLQ 移動

- 前提条件とデータ: 承認済み redrive policy を設定した分離 main queue/DLQ、一意なタスク、本番実行時の動作を変えない 3 回すべての受信での障害注入。
- 手順:
  1. 配信のたびに処理を失敗させる。
  2. redrive と終端状態が観測できるか期限が切れるまで、main queue/DLQ と event-status API をポーリングする。
  3. イベントが main queue から取得できず、DLQ に存在することを確認する。
- 期待結果 (`CR-003-AC-003` に基づく): 3 回目の受信時に、worker は未確認の失敗を返す前に `eventStatus=dlq` を書き込む。visibility の期限後に SQS redrive がメッセージを `task-created-events-dlq` に移動する。
- クリーンアップ: テスト DLQ メッセージとタスクを削除する。emulator テスト環境を破棄できる場合も、分離 queue のみを削除する。
- 証跡: 受信回数、DLQ メッセージ識別子、main queue に存在しないこと、保存/API の `dlq` 状態。
- 制約: `dlq` の DynamoDB 更新自体が失敗すると、タスク状態が `retrying` のままでも SQS がメッセージを redrive する場合がある。これは許容済みの残存リスク。

### `TC-043` — 重複イベントの冪等性

- 前提条件とデータ: 一意なイベントを持つタスク。同じメッセージを複数回 (正常処理後の重複を含む) 配信できるテスト runner。
- 手順:
  1. イベントを正常に処理する。
  2. 同一イベントを再配信し、タスク状態をポーリングする。
  3. 観測可能な処理効果/冪等性記録とメッセージ確認応答の動作を確認する。
- 期待結果 (`CR-003-AC-004` に基づく): 実質的なイベント処理は最大 1 回だけ行われる。重複配信は安全に確認応答され、状態や効果を重複させず、成功状態を後退させない。
- クリーンアップ: テストタスクと分離された配信状態を削除する。
- 証跡: 重複配信、永続化された冪等性状態または効果の件数、最終タスク状態。
- 保存済み冪等性の証拠: タスクアイテムの `processedEventIds` にイベント ID が 1 回だけ含まれる。重複配信で ID が追加されず、`processed` 状態も後退しない。

### `TC-044` — E2E でのイベント状態表示

- 前提条件とデータ: 分離 E2E 環境、認証済みユーザー、一意なタスク。
- 手順:
  1. ブラウザーでタスクを作成し、期限付きポーリングでイベント状態が更新されることを確認する。
  2. タスク一覧と event-status API が同じ最終状態を示すことを確認する。
- 期待結果 (`CR-003-AC-001` に基づく): 実 queue を使う通常フローが最終的に `processed` を表示する。再試行/DLQ の障害注入は Vitest に限定する。
- クリーンアップ: テストで作成したタスク/メッセージのみを削除する。
- 証跡: Playwright の assertion と JUnit/HTML 成果物。

### `TC-045` — TC-018 から TC-039 までの回帰

- 前提条件とデータ: テストデータを分離した既存の Compose テスト環境。
- 手順:
  1. CR-003 worker ケースを含む backend Vitest suite 全体を実行する。
  2. `TC-018`–`TC-039` を含む Playwright E2E ケースをすべて実行する。
- 期待結果: 既存の失敗テストを削除・skip・弱体化せず、未承認の期待結果を設定しない。別途明示的に承認されない限り、確立済みの queue 利用不可時の動作を変更しない。
- クリーンアップ: 既存のテストごとのクリーンアップを行う。
- 証跡: 正確なコマンド、結果、失敗と修正を `TR-007` に記録する。

## カバレッジと不足

- 対象に含む品質上の懸念: 通常処理、再試行と最終成功、受信回数上限による redrive、DLQ の可視性、重複配信、状態の観測性、回帰。
- 再試行回数・遅延、DLQ、冪等性、状態、enqueue 失敗、テスト用障害注入の方針判断は [CR-003](../requirements/change-analysis-cr-003.md) に記録する。
- 現在の基準では SQS redrive policy と DLQ 操作への emulator 対応が確立していない。直接検証し、非対応の場合に AWS Emulator を別サービスへ置き換えない。
- 最大 1 回の処理保証は現在の DynamoDB イベント処理効果に適用する。将来のイベントにも一意なイベント ID と同じ conditional state-update 規約を使う必要がある。
- 残存リスク: redrive 直前の DynamoDB 終端状態更新に失敗した場合、DLQ のメッセージ存在と API の `eventStatus` が食い違う可能性がある。修復機構は対象外。
- 対象外: タスク保存/enqueue の transactional outbox、送信受理後に応答を失った場合の回復、本番 AWS との忠実性、手動 DLQ 再処理。
