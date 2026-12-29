# 変更要求

- 起点 Issue: [#12](https://github.com/kamn-sap/web-app-qe-poc/issues/12) — `CR-003`（終了済み。過去のトレーサビリティ記録）
- 依頼者: User
- 日付: 2026-12-29

## 背景と課題

現在の `FUNC-010` は worker の成功を `eventStatus=processed` として記録し、enqueue の失敗は `failed` として報告する。queue の redrive policy は文書化されておらず、worker 処理には永続的な重複防止策がなく、API から retry と終端状態の dead-letter を区別できない。そのため、一時的な worker 障害でイベントが未処理のまま残っても、定義済みの復旧経路がない。

## 変更内容

- worker の処理は合計3回（初回配信と2回の retry）までとし、SQS visibility timeout を10秒に固定する。
- 3回目で失敗したイベントは SQS redrive policy により `task-created-events-dlq` へ移動し、メッセージを14日間保持する。
- task-created message ごとに一意の `eventId` を含め、条件付き DynamoDB update と task item の `processedEventIds` を使って処理を冪等にする。
- `eventStatus` で `pending`、`retrying`、`processed`、`dlq`、`failed` を報告し、`failed` は enqueue 失敗だけに使用する。
- `aws-emulator-init` で両 queue と redrive policy を用意し、タスク作成時の enqueue 失敗契約（`201` と `failed`）を維持する。

## 受入基準

| ID | 前提・条件 | 操作・契機 | 期待結果・観測可能な結果 |
| --- | --- | --- | --- |
| CR-003-AC-001 | 有効な task-created event が enqueue され、対応する task が存在する | worker が受信・処理する | task は `processed` となり、message は ack され、`eventId` は `processedEventIds` に1度だけ保存される。 |
| CR-003-AC-002 | worker の初回受信で一時的な処理失敗が発生する | 10秒後に SQS が再配信する | 状態は `retrying` となり、その後の受信が成功すると `processed` を記録して message を ack する。 |
| CR-003-AC-003 | 3回の受信すべてで処理に失敗する | SQS redrive policy が message を移動する | worker は message を未 ack のままにする前に `dlq` を記録し、message は14日間保持する設定の `task-created-events-dlq` に移動する。 |
| CR-003-AC-004 | 処理成功後に同じ `eventId` が複数回配信される | worker が重複を処理する | 処理済み ID や状態への重複した影響は記録されない。重複 message は ack され、状態は `processed` のままとなる。 |
| CR-003-AC-005 | 既存のタスク作成、queue 利用不可時の動作、event API、その他のアプリケーション動作を実行する | 回帰 test を実行する | enqueue 失敗時は HTTP `201` と `eventStatus=failed` を維持し、その他の既存動作も変わらない。 |

# 変更分析

- 変更要求 ID: `CR-003`
- 依頼: retry、DLQ 処理、冪等性により SQS event 処理の信頼性を向上する
- 依頼者: User
- 日付: 2026-12-29
- 状態: 下書き
- 基準: `main` の `dc1b76a4bcfedec2cffdc30fb0cdaa940de46df1`
- 要件: [requirements-v1.0.md](./requirements-v1.0.md)
- 機能仕様: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- AWS 連携: [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md)
- データベース: [database-design-v1.0.md](../architecture/database-design-v1.0.md)
- Worker: `backend/src/worker.ts`
- テスト設計: [TD-007](../test-design/cr-003-test-design.md)

## トレーサビリティと影響

- 関連要件:
  - `REQ-006` が直接影響を受ける。非同期イベント処理を、上限付き retry、DLQ へのルーティング、重複耐性、観測可能な処理状態に対応させる。
  - イベント状態の更新を所有者/タスクの範囲に限定するため、`REQ-002` も引き続き適用される。
  - queue と DLQ の初期化は Compose 環境の一部であるため、`REQ-007` も引き続き適用される。
- 関連機能:
  - `FUNC-010` が直接影響を受ける。retry、dead-letter、冪等性、状態の意味を変更する。
  - タスク作成がイベントを enqueue し初期状態を報告するため、`FUNC-004` は回帰確認対象である。
  - status を client に返すため、`FUNC-003` とタスク event-status endpoint は回帰確認対象である。
- 影響するインターフェースとデータ:
  - `GET /api/tasks/{taskId}/events` と task-list の状態 serialization が更新後の status 語彙を公開する。
  - DynamoDB `eventStatus` に retry/DLQ 状態を追加し、task 属性 `processedEventIds` に冪等性 key を記録する。別 table は追加しない。
  - SQS main queue の作成に redrive policy を加え、別途 provision する DLQ を必要とする。
- 品質観点:
  - `QV-017`（信頼性 / 無欠陥性）: retry や重複処理が予期しない状態を生まないこと。
  - `QV-019`（信頼性 / フォールトトレランス）: 一時的な処理失敗に耐え、終端失敗を分離すること。
  - `QV-020`（信頼性 / 回復性）: dead-letter された message を後で回復できるよう識別可能にすること。この変更では回復/replay 操作を想定しない。
  - `QV-008`（互換性 / 相互運用性）: SQS の受信、visibility、redrive、DLQ 動作が AWS Emulator の service 契約に一致すること。
  - `QV-022`（セキュリティ / 完全性）: 状態更新に一貫性があり、重複配信で状態が後退しないこと。
  - `QV-029`（保守性 / 分析可能性）: retry と終端状態を API 状態、ログ、仕様、test 証跡から追跡できること。
  - `QV-031`（保守性 / テスト容易性）: retry/DLQ の結果と失敗注入を、本番専用 test hook なしで再現できること。
- 回帰確認領域:
  - Backend Vitest のタスク作成/SQS test と worker 処理。
  - E2E `TC-018`〜`TC-039`、特に `TC-021` タスク作成、`TC-026` event polling、`TC-032` タスク状態表示、全体の `TC-039` 回帰。
- 影響する仕様:
  - [requirements-v1.0.md](./requirements-v1.0.md): `REQ-006` と CR-003 の改訂履歴を更新。
  - [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md): `FUNC-004`/`FUNC-010`、status の語彙、event 遷移を更新。
  - [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md): main/DLQ queue、redrive 設定、retry と acknowledgment の流れ、emulator の制約を記録。
  - [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml): `eventStatus` の値と event response schema を記録。
  - [database-design-v1.0.md](../architecture/database-design-v1.0.md): `processedEventIds` と status schema を記録。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| retry 上限を定める最大 receive count（初回配信を含む）はいくつか。 | redrive policy、試行回数、API 状態遷移のタイミング、test 期待値を決める。 | ✅ 決定済み: `maxReceiveCount=3`（初回配信と2回の retry）。3回目の失敗を終端とする。 |
| retry delay/backoff はどうするか。固定の SQS visibility timeout か、段階的な間隔か。 | retry 頻度と標準 SQS redrive だけで方針を満たすかに影響する。 | ✅ 決定済み: `VisibilityTimeout=10` 秒に固定し、指数 backoff は使わない。 |
| DLQ の queue 名と保持期間はどうするか。 | Compose リソース名、redrive 先、初期化、運用に影響する。 | ✅ 決定済み: 既存 main queue 名 `task-created-events`、DLQ `task-created-events-dlq`、保持期間 `1209600` 秒（14日）。 |
| 承認する冪等性 key と永続化方式は何か（task ID/event ID、条件付き task 状態更新、別の永続 record）。 | 重複保証、database schema、部分成功後の回復、競合処理に影響する。 | ✅ 決定済み: message body の event `eventId` を使い、条件付き update と task item の処理済み event ID を使う。別 table は作らない。 |
| DLQ に到達した message について、client にどの `eventStatus` と遷移を公開するか。 | API 互換性、および worker、DLQ consumer、その他の機構のどれが終端状態を記録するかに影響する。 | ✅ 決定済み: `pending`、`retrying`、`processed`、`dlq`、`failed` を使用し、任意の `processing` は省略する。worker は3回目の失敗後、redrive 前に `dlq` を書き込む。 |
| 本番コードに test hook を残さず、一時的な失敗をどう注入するか。 | test 専用 worker build/runner または既存 service の障害制御機構が必要かを決める。 | ✅ 決定済み: Vitest 専用 worker runner/fake SQS または依存注入を使用する。E2E test は実 queue の正常処理/状態のみを確認する。本番用 failure hook は追加しない。 |
| worker retry/DLQ 状態とは別に、enqueue 失敗では引き続き `failed` を使用するか。 | `FUNC-004`、event API client、既存 outage test との互換性を決める。 | ✅ 決定済み: 現行動作を維持する。タスク作成は `201` と `eventStatus=failed` を返す。 |
| DLQ consumer なしで API に見える `dlq` 状態をどう記録するか。 | SQS redrive の直前に状態更新が失敗する可能性があり、自動修正手段がない。 | ✅ 決定済み: worker は3回目の失敗後、message を未 ack のままにする前に `dlq` を書き込む。別 DLQ consumer は設けない。DynamoDB 更新が失敗すると、DLQ message と `eventStatus=retrying` が併存する可能性がある。これは残存リスクとして記録し、CR-003 では修復機構を追加しない。 |
| event 処理前に task が削除された場合はどうするか。 | task に状態を保持できず、対応する API-visible status がないまま message が retry/redrive される可能性がある。 | ❓ 未規定。この変更では task 削除時の復旧や特別な acknowledgment 動作を導入しない。 |
| AWS Emulator は必要な SQS redrive 属性と receive count をサポートするか。 | 未対応の場合、この環境では DLQ 動作を検証できない。 | 🔍 実装時に確認する。別 emulator に置き換えない。 |

## 実装開始条件

実装と検証に必要な方針判断は上記に記録済みである。AWS Emulator が SQS redrive をサポートすることを確認し、別 emulator に置き換えない。
