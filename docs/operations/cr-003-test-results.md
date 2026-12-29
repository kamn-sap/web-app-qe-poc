# テスト実行結果

- 実行 ID: `TR-007`
- 実行日: 2026-12-29
- 変更要求 / PR: `CR-003` / [#7](https://github.com/kamn-sap/web-app-qe-poc/pull/7)
- 環境とバージョン: 分離 Docker Compose project `web-app-qe-poc-cr003`、AWS Emulator、DynamoDB Local、backend Node.js 26 / Vitest 3.2.4、Playwright 1.56.1
- 検証した実装 commit: `b88129062117e5625b4fa66befe17659a93ae151`
- テスト設計: [TD-007](../test-design/cr-003-test-design.md)
- 変更分析: [CR-003](../requirements/change-analysis-cr-003.md)

## テストケース

| テスト ID (`TC-*`) | 状態 (成功 / 失敗 / 未実行) | 実際の結果 | 証跡 |
| --- | --- | --- | --- |
| `TC-040` | 成功 | Main queue の visibility timeout は 10 秒、redrive 先は `task-created-events-dlq`、最大受信回数は 3、DLQ 保持期間は 1,209,600 秒だった。 | `backend/test/worker.test.ts` |
| `TC-041` | 成功 | 初回失敗は保存先と API で `retrying` として観測された。2 回目の受信が成功し、イベント ID が 1 件保存され、`processed` として返されて確認応答された。 | Backend Vitest 出力 |
| `TC-042` | 成功 | 3 回の受信失敗を確認し、状態は `dlq` になった。AWS Emulator がメッセージを DLQ に移動し、worker は確認応答しなかった。 | Backend Vitest 出力 |
| `TC-043` | 成功 | 同一イベントの再配信は確認応答され、`processedEventIds` の重複や `processed` からの状態後退はなかった。 | Backend Vitest 出力 |
| `TC-044` | 成功 | Playwright で実 queue のタスクイベントが `processed` になることを確認し、E2E 12 ケースすべてが成功した。 | Playwright 出力と session 内成果物 |
| `TC-045` | 成功 | Backend suite 全体で 22 tests、既存回帰を含む E2E suite 全体で 12 tests が成功した。 | Backend Vitest と Playwright の出力 |

## 検査

| 正確なコマンド / 検査 | 終了 status | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `docker compose -p web-app-qe-poc-cr003 -f compose.yaml -f /home/coco/.copilot/session-state/1ec0698e-1523-4423-8ec7-4febeeedee73/cr003-compose.override.yaml run --rm --build --no-deps backend sh -c 'npm run typecheck && npm test'` | 0 | Backend typecheck が成功し、Vitest 5 files / 22 tests が成功。 | Backend container 出力 |
| `docker compose -p web-app-qe-poc-cr003 -f compose.yaml -f /home/coco/.copilot/session-state/1ec0698e-1523-4423-8ec7-4febeeedee73/cr003-compose.override.yaml run --rm --build --no-deps frontend npm run build` | 0 | TypeScript project build と Vite production build が成功。 | Frontend container 出力 |
| `docker run --rm --network web-app-qe-poc-cr003_default -e E2E_BASE_URL=http://172.20.0.6:5173 -e SEED_USERNAME=demo -e SEED_PASSWORD=demo-password -e SEED_USER_ID=demo-user -e JWT_SECRET=local-development-only-secret-change-me -v /home/coco/.copilot/session-state/1ec0698e-1523-4423-8ec7-4febeeedee73/e2e-artifacts:/workspace/tests/e2e/artifacts web-app-qe-poc-cr003-e2e sh -c 'npm run typecheck && npm test'` | 0 | E2E TypeScript 検査が成功し、Playwright 12 tests すべてが成功。 | Playwright 出力。成果物は session 内のみで、commit されていない |
| `git diff --cached --check` | 0 | 成功 | 実装 commit 前に whitespace error なし。 |
| PR CI — [Test workflow](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52352290074)、[Docs check](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52352289915) | 0 | 成功 | PR head `7186bf5` で両 check が成功。Test workflow では backend typecheck、frontend build、Compose validation、backend Vitest、API smoke、E2E typecheck、Playwright E2E が成功。 | GitHub Actions log |

## 失敗、差異、未検証範囲

- `TC-040` の初回実行は、assertion が `maxReceiveCount` を文字列と想定した一方、AWS Emulator は数値で返したため失敗した。観測した数値 `3` を期待するよう assertion を修正した。policy 値と要件は変更していない。backend 全体の再実行で成功した。
- 初回 E2E runner は `http://frontend:5173` を使用し、Vite の host check が host header を拒否して HTTP 403 で timeout した。runner を frontend の Compose IP に変更した。アプリケーションコードは変更していない。
- 次の E2E runner 試行は、必要な `SEED_USERNAME`、`SEED_PASSWORD`、`SEED_USER_ID`、`JWT_SECRET` がなく、テスト収集前に停止した。分離 Compose の開発用値を渡すことで E2E suite 全体が実行され成功した。
- これらの E2E 起動失敗は環境/runner 設定によるもので、アプリケーション assertion の失敗ではない。省略せずここに記録する。
- PR CI は head `7186bf5` で成功した。後続の文書のみの commit でリンクを記録したため、最新 head の check 状態は [PR #7](https://github.com/kamn-sap/web-app-qe-poc/pull/7) で確認する。人間によるレビューや承認は未実施。
- 対象外: 本番 AWS との忠実性、手動 DLQ 再処理、redrive 前に `eventStatus=dlq` の書き込みが失敗した場合の修復、メッセージ処理前のタスク削除、送信受理後に応答を失った場合の回復。これらは承認済み CR-003 の範囲外、または [CR-003 分析](../requirements/change-analysis-cr-003.md) で未決定。
