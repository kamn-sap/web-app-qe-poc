# AWS Emulator F009/F010 テスト設計

- 設計 ID: `TD-003`
- 変更要求: `AWS-EMULATOR-F009-F010`
- 状態: 草案
- 要件: `REQ-002`、`REQ-005`、`REQ-006`、`REQ-007`
- 機能: `FUNC-004`、`FUNC-006`、`FUNC-009`、`FUNC-010`
- 品質観点: `QV-008`、`QV-017`、`QV-019`、`QV-021`、`QV-022`、`QV-029`、`QV-031`
- 関連仕様: [要件 v1.0](../requirements/requirements-v1.0.md)、[機能仕様 v1.0](../specifications/functional-specifications-v1.0.md)、[AWS 連携 v1.0](../architecture/aws-integration-v1.0.md)、[TD-002](./v1.0-test-design.md)

## 範囲と方針

- 対象範囲: Compose 起動と AWS resource 初期化、実際の S3 添付 upload/download/delete、実際の SQS send/receive/worker 処理、期限付きイベント状態ポーリング、emulator 停止時の失敗動作、既存 backend 回帰。
- 対象外: AWS IAM/セキュリティ検証、本番 service との忠実性、再試行/DLQ/冪等性の保証、部分成功の補償、負荷テスト、browser E2E。承認済み v1.0 仕様にはこれらの受入基準が定義されていない。
- テスト層: Compose 環境/結合、Vitest と smoke script による API 結合、制御されたサービス停止の 1 回実行。
- 環境と分離: 専用 Compose service と UUID ベースの一意なタスク/ファイル名を使い、破棄可能なローカルテスト環境で実行する。emulator のメモリ内状態は永続化されない。テスト自身のタスクと添付を削除し、既存 volume や無関係なファイルは削除しない。
- 非同期処理: イベント状態 endpoint を 200 ms 間隔、最大 30 秒でポーリングする。固定 sleep や期限切れを合格としない。
- 証跡: 正確なコマンドと終了コード、Compose service 状態、観測した API status/content、worker の結果、失敗時の emulator/backend log、source commit SHA、失敗した試行と修正を `TR-003` に記録する。

## テスト条件

| 条件 | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | リスク / 根拠 |
| --- | --- | --- | --- |
| Compose 起動準備完了と必要な bucket/queue の冪等作成 | `REQ-007` | `QV-029`, `QV-031` | S3/SQS resource が利用可能になる前に app/worker を起動しない。 |
| 添付 upload、同一バイト列の download、delete、メタデータ削除、削除後の `404` | `REQ-005` | `QV-008`, `QV-021`, `QV-022`, `QV-031` | 成功経路で実際の S3 互換性、認可境界、DynamoDB/S3 の観測可能な整合性を確認する。 |
| タスク作成イベントと worker による `processed` までの処理 | `REQ-006` | `QV-008`, `QV-017`, `QV-031` | 固定 sleep を使わず、実際の SQS send/receive/delete と永続イベント状態を確認する。 |
| upload 中の S3 停止 | `REQ-005` | `QV-019`, `QV-022` | 依存先停止時は汎用エラーや成功形式の応答ではなく `503` を返す。 |
| タスク登録中の SQS 停止 | `REQ-006` | `QV-019`, `QV-022` | 保存済みタスクを維持し、`eventStatus=failed` を示す。 |
| 既存 F001–F008 動作と API smoke の回帰 | `REQ-001`–`REQ-004`, `REQ-007` | `QV-021`, `QV-022`, `QV-031` | 新しい依存先と Compose 起動によりアプリケーションの中核動作が後退しないことを確認する。 |

## テストケース

| テスト ID | 設計 (`TD-*`) | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | 層 | 優先度 |
| --- | --- | --- | --- | --- | --- |
| `TC-012` | `TD-003` | `REQ-007` | `QV-029`, `QV-031` | Compose/結合 | 高 |
| `TC-013` | `TD-003` | `REQ-005` | `QV-008`, `QV-021`, `QV-022`, `QV-031` | API/結合 | 高 |
| `TC-014` | `TD-003` | `REQ-006` | `QV-008`, `QV-017`, `QV-031` | API/結合 | 高 |
| `TC-015` | `TD-003` | `REQ-005` | `QV-019`, `QV-022` | API/結合 | 高 |
| `TC-016` | `TD-003` | `REQ-006` | `QV-019`, `QV-022` | API/結合 | 高 |
| `TC-017` | `TD-003` | `REQ-001`–`REQ-004`, `REQ-007` | `QV-021`, `QV-022`, `QV-031` | Vitest/API smoke | 高 |

### `TC-012` — Compose 起動準備と AWS resource 初期化

- 前提条件とデータ: Docker/Compose が利用でき、破棄可能なテスト環境である。
- 手順: `docker compose config --quiet` を実行してから `docker compose up --build -d` を実行する。`docker compose ps` と initializer log を確認する。emulator volume を削除せずに起動を繰り返す。
- 期待結果: frontend、backend、worker、DynamoDB Local、AWS Emulator が利用可能になり、bucket `task-attachments` と queue `task-created-events` が初期化される。破壊的エラーなく再初期化できる。
- クリーンアップ: 証跡収集後、この変更用 Compose project のみを停止し、無関係なデータや volume は保持する。
- 証跡: Compose config、service health/state、initializer 出力、正確な package/image build 結果。

### `TC-013` — S3 添付ライフサイクル

- 前提条件とデータ: 認証済み所有者、所有タスク、初期化済み AWS Emulator、一意な binary content と filename。
- 手順: 許可 Content-Type で 5 MiB + 1 byte の upload を試す。許可添付を upload し、1 件を download してバイト列/content type を完全一致で比較する。両方を delete し、タスクを query して削除済み添付の download を試す。`TD-006` で 5 MiB ちょうどの許可と Content-Type allowlist のケースを追加する。
- 期待結果: サイズ超過 upload はメタデータを作らず `400` を返す。有効な 2 件は `201` を返す。download のバイト列/content type が一致し、各 delete は `204`、メタデータは削除され、後続 download は `404` を返す。
- クリーンアップ: タスクと残存テスト添付を削除する。
- 証跡: API status/body、content hash/size、テスト cleanup の結果。

### `TC-014` — SQS イベント処理

- 前提条件とデータ: 認証済み所有者、AWS Emulator と worker が起動済み。
- 手順: 一意なタイトルのタスクを登録し、`GET /api/tasks/{taskId}/events` を 200 ms 間隔、最大 30 秒でポーリングする。
- 期待結果: タスク登録が成功し、期限前に状態が `processed` となる。worker は処理済みメッセージを確認応答する。期限時点で pending なら失敗。
- クリーンアップ: テストタスクを削除する。
- 証跡: API 応答、観測した状態/時系列、関連 worker log。

### `TC-015` — S3 停止

- 前提条件とデータ: backend と DynamoDB Local が稼働し、service 起動準備後に Compose で `aws-emulator` のみ停止する。認証済みユーザーと所有タスクを使う。
- 手順: emulator 停止中にファイルを upload する。
- 期待結果: HTTP `503` と依存先利用不可 error を返し、添付成功応答/メタデータは作成されない。
- クリーンアップ: `aws-emulator` を復旧し、依存先回復後にテストタスクを削除する。
- 証跡: stop/start command と終了コード、API status/body、backend log。

### `TC-016` — SQS 停止

- 前提条件とデータ: backend と DynamoDB Local が稼働し、backend を利用可能なまま `aws-emulator` のみ停止する。認証済みユーザーを使う。
- 手順: タスクを登録し、そのイベント状態 endpoint を query する。
- 期待結果: タスクは保存され (`201`)、応答と状態 endpoint は `eventStatus=failed`/`failed` を示す。DynamoDB failure は想定されず、成功扱いで報告しない。
- クリーンアップ: `aws-emulator` を復旧し、テストタスクを削除する。
- 証跡: stop/start command と終了コード、タスク/状態の応答、backend log。

### `TC-017` — 既存 backend と smoke の回帰

- 前提条件とデータ: Compose の依存先すべてが起動し、破棄可能なローカルテスト環境である。
- 手順: `docker compose run --rm backend npm test`、backend typecheck、frontend build、`docker compose exec backend npm run smoke:api` を実行する。
- 期待結果: 既存の機能テストは期待値を弱めず成功する。Vitest と API smoke は AWS Emulator を使った S3/SQS 成功経路を検証する。smoke script は API、worker、依存先の失敗を報告する。
- クリーンアップ: suite/smoke が作成した UUID ベースのテストデータのみ削除する。
- 証跡: 正確な command 出力と終了コードを `TR-003` に記録する。

## カバレッジと不足

- 対象に含む品質上の懸念: 成功/失敗、永続化、連携互換性、タスク所有者の回帰、サービス起動/準備完了、観測可能なエラー/状態動作。
- 対象外: 性能、セキュリティ検査、IAM policy 動作、検証した操作を超える emulator/AWS の同等性、再試行/DLQ/重複配信、S3/DynamoDB 部分障害からの回復。v1.0 でこれらの受入基準は承認されていない。
- 未決事項: package release の pinning、再試行/DLQ/冪等性と visibility-timeout の方針、S3/DynamoDB 部分成功の補償。変更分析と PR に記録し、判断を推測しない。
