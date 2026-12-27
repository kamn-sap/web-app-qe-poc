# Phase 1 テスト実行結果

- 実行結果 ID: `TR-002`
- 実行日: 2026-12-27
- 変更依頼 / PR: `PHASE1-V1.0` / [#2](https://github.com/kamn-sap/web-app-qe-poc/pull/2)
- 環境: Linux、Docker 29.1.3、Docker Compose 2.40.3、Node.js v26.15.1 / npm 11.21.3（コンテナ）、DynamoDB Local 3.3.2
- 検証対象コミット: `6426dc30ef1ee83c03bd4d77b4ea49b762475a7b`
- 仕様: [requirements v1.0](../requirements/requirements-v1.0.md)、[functional specifications v1.0](../specifications/functional-specifications-v1.0.md)、[TD-002](../test-design/v1.0-test-design.md)
- AWS ローカルサービス: DynamoDB Local のみ起動。公式 S3/SQS emulator は未確認のため選定・起動していない。

> 履歴記録: これは PR #2 時点の実行結果です。後続の AWS Emulator 検証は [TR-003](./aws-emulator-f009-f010-test-results.md) に別途記録し、この記録の未実行結果は遡及変更しません。

| テスト ID (`TC-*`) | 状態 | 実結果 | 証跡 |
| --- | --- | --- | --- |
| `TC-001` | pass | Compose の frontend/backend/worker/DynamoDB Local が起動。frontend `200`、backend health `200`、seed は成功。worker は未構成 SQS を明示して待機。 | 下記 Compose/health/seed コマンド |
| `TC-002` | pass | 有効ログイン `204`、me `200`、logout `204`、logout 後 me `401`。不正ログイン `401`。HttpOnly/SameSite cookie をテスト。 | Backend Vitest |
| `TC-003` | pass | DynamoDB Local に対してタスク作成・取得・編集・削除が成功。SQS 未構成は `eventStatus=failed` として明示。 | Backend Vitest、手動 API スモーク |
| `TC-004` | pass | Unicode タイトル120/121文字、説明2,000/2,001文字、空タイトル、型違いの unit/API 検証。 | `task-validation.test.ts`、手動 API スモーク |
| `TC-005` | pass | 大文字小文字を区別しない検索と部分一致検索でタスクを確認。 | Backend Vitest、手動 API スモーク |
| `TC-006` | not run | 添付 API の未設定 S3 時 `503` は確認。S3 upload/download/delete 成功、サイズ境界および S3 障害注入は、公式エミュレーター未決定のため未実行。 | Vitest の添付エラー検証 |
| `TC-007` | not run | worker コンテナは起動するが、公式 SQS emulator 未確認のため queue 送信・受信・処理済み状態への遷移は未実行。 | worker startup log |
| `TC-008` | pass | 他利用者所有タスクへの get/patch/delete は `404`。一覧に他利用者タスクが含まれない。 | Backend Vitest |
| `TC-009` | pass | 未設定 SQS はタスクを保存して `eventStatus=failed` を返し、未設定 S3 は添付 API で `503`。実サービス停止を用いた障害注入は未実行。 | Backend Vitest、手動 API スモーク |
| `TC-010` | pass | seed を2回実行して固定 fixture が重複しないことを確認。SQS 未構成を `eventStatus=failed` と明示し、資格情報は出力しない。 | `docker compose run --rm backend npm run seed`（2回） |
| `TC-011` | pass | OpenAPI YAML 構文、REQ/FUNC ID 範囲、docs 相対リンクを静的検査。OpenAPI 契約適合 validator は実行していない。 | Python 静的検査 |

## 検査

| 正確なコマンド / 検査 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `docker compose config --quiet` | 0 | pass | Compose 定義を解析 |
| `docker compose up --build -d` | 0 | pass | frontend/backend/worker/dynamodb-local の起動 |
| `docker compose ps` | 0 | pass | 4サービスが `Up` |
| `curl -fsS -o /dev/null -w 'frontend_status=%{http_code}\n' http://localhost:5173/` | 0 | pass | `frontend_status=200` |
| `curl -fsS http://localhost:3000/api/health` | 0 | pass | `{"status":"ok"}` |
| `docker compose run --rm backend npm run seed` | 0 | pass | Seed user ID の準備完了。資格情報は非出力 |
| `docker compose run --rm backend npm test` | 0 | pass | 3 test files、7 tests passed |
| `docker compose run --rm --no-deps backend npm run typecheck` | 0 | pass | TypeScript diagnostics なし |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | pass | Vite production build 成功 |
| Python 標準入力の静的検査 | 0 | pass | OpenAPI YAML 3.1.0/8 paths、REQ-001〜009、FUNC-001〜010、docs 相対リンク |
| `docker compose exec backend npm run smoke:api` | 0 | pass | login, validation, task CRUD, search, event failure state, S3 failure, logout |

API スモークは [phase1-smoke.mjs](../../backend/scripts/phase1-smoke.mjs) から `http://localhost:3000` へ bounded readiness polling（最大30秒）後に実施した。テスト用タスクは同シナリオ中に削除した。イベント状態は SQS 未設定により `failed` と確認し、非同期処理の成功とは扱っていない。

## 失敗・修正・未検証事項

### 初回 Compose 起動

- 観測: DynamoDB Local のログに `SQLiteException: [14] unable to open database file`、Backend/Worker に `DynamoDB is unavailable` が出て起動できなかった。
- 原因: 初回の named volume は root 所有で、DynamoDB Local コンテナの実行 UID 1000 が書き込めなかった。
- 修正: UID 1000 のホスト所有ディレクトリ `.local/dynamodb/` を bind mount し、DynamoDB readiness を最大30秒の bounded retry に変更した。
- 再検証: `docker compose up --build -d` 成功、seed 成功、backend/frontend health 応答を確認。

### 初回 Backend test run

- 実行: `docker compose run --rm backend npm test` を他の Docker Compose build/typecheck/frontend build/seed と同時に実行。
- 保存した失敗出力: `FAIL test/task-api.test.ts ... Test timed out in 5000ms.`
- 分析: この実行では DynamoDB Local の初期起動と複数コンテナ作業が同時進行していた。DynamoDB が ready になった後の対象単体再実行は成功（833 ms）、全テスト再実行も成功した。失敗は環境起動競合時のテスト runner 既定5秒 timeout と判断し、既定 timeout を40秒に設定した。テストケース・期待結果の変更やスキップはしていない。
- 再検証: `docker compose run --rm backend npm test` 成功、3 files / 7 tests passed。TC-006/TC-007 が実行不能という AWS emulator の制約は別途残る。

### 未実行・未確認

- S3/SQS の AWS 公式ローカル emulator は本作業で確認できず、代替の MinIO/ElasticMQ/LocalStack は選定していない。
- よって添付の成功経路と実キューの worker 処理は未検証。F009/F010 および「主要シナリオ全体が成功する」完了条件は未達である。
- ブラウザ自動 E2E、実 S3/SQS の障害注入、性能試験、OpenAPI 契約 validator は未実行。
- [AWS 連携仕様](../architecture/aws-integration-v1.0.md)と [変更分析](../requirements/change-analysis-phase1-v1.0.md) の未決定事項を PR でレビューする必要がある。
