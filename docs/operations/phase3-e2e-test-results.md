# Phase 3 E2E テスト実行結果

- 実行 ID: `TR-004`
- 実行日: 2026-12-27
- 変更要求 / PR: `PHASE3-E2E-CI` / [#4](https://github.com/kamn-sap/web-app-qe-poc/pull/4)
- テスト設計: [TD-004](../test-design/phase3-e2e-test-design.md)
- 要件 / 機能: `REQ-001`–`REQ-009`、`FUNC-001`–`FUNC-010`
- 品質観点: `QV-001`、`QV-002`、`QV-008`、`QV-011`、`QV-012`、`QV-017`、`QV-021`、`QV-022`、`QV-029`、`QV-031`
- ローカルで検証した E2E source commit: `a43e978f06e278a319376feb42a6af97ad42218a`
- 環境: Linux、Node.js `v26.15.0`、npm `12.2.3`、Docker Compose `2.40.3+ds1-0ubuntu1`、Playwright `1.56.1` (`mcr.microsoft.com/playwright:v1.56.1-noble`)、既存の AWS Emulator と DynamoDB Local の Compose service。

## テストケース

| テスト ID (`TC-*`) | 状態 | 実際の結果 | 証跡 |
| --- | --- | --- | --- |
| `TC-018` | 成功 | ブラウザーで seed 資格情報による認証が成功し、タスク一覧が表示された。 | Playwright JUnit/HTML report |
| `TC-019` | 成功 | 不正な資格情報ではエラーが表示され、タスク一覧は表示されなかった。 | Playwright JUnit/HTML report |
| `TC-020` | 成功 | logout 後にログインフォームへ戻り、再読み込みしても認証済みアクセスは復元されなかった。 | Playwright JUnit/HTML report |
| `TC-021` | 成功 | 一意な識別子付きタスクを UI から作成、編集、削除した。 | Playwright JUnit/HTML report |
| `TC-022` | 成功 | タイトルと説明の部分検索は大文字小文字を区別せず一致し、不一致データは表示されなかった。 | Playwright JUnit/HTML report |
| `TC-023` | 成功 | タイトル 1/120 文字は受理され、trim 後空/121 文字は拒否された。空/2,000 code-point の説明は受理され、2,001 は拒否された。不正な送信内容は保存されなかった。 | Playwright JUnit/HTML report |
| `TC-024` | 成功 | 異なる署名済み test principal から所有者のタスクは見えず、GET/PATCH/DELETE は `404` を返し、所有者データは変更されなかった。 | Playwright JUnit/HTML report |
| `TC-025` | 成功 | ブラウザーでの upload/download はバイト列を保持し、削除で添付が除去され、10 MiB + 1 byte は拒否された。 | Playwright JUnit/HTML report |
| `TC-026` | 成功 | 新規作成タスクの表示イベント状態は 30 秒の期限前に `processed` となった。 | Playwright JUnit/HTML report |

Playwright 最終結果: 9 tests 成功、0 失敗、0 skip。実行後の所有者スコープ API query では E2E 実行識別子を含むタスクは 0 件だった。

## 検査

以下の各コマンドは終了コード `0`。

| 正確なコマンド / 検査 | 終了 status | 結果 |
| --- | --- | --- |
| `npm --prefix tests/e2e run typecheck` | 0 | Playwright suite の TypeScript 検査が成功。 |
| `docker compose build backend frontend` | 0 | Backend と frontend の image を build。 |
| `docker compose run --rm --no-deps --entrypoint npm backend run typecheck` | 0 | Backend の TypeScript 検査が成功。 |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | Frontend の TypeScript と production build が成功。 |
| `docker compose config --quiet` | 0 | 基本 Compose 設定は有効。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml config --quiet` | 0 | E2E overlay 設定は有効。 |
| `docker compose up --build --detach` | 0 | Frontend、backend、worker、DynamoDB Local、AWS Emulator が起動し、emulator 初期化が完了。 |
| `docker compose exec -T backend npm run seed` | 0 | Seed command が完了。再利用したローカル DynamoDB volume に固定 seed task が既にあり、E2E ケースでは seed task を使用しなかった。 |
| `docker compose run --rm backend npm test` | 0 | Vitest: 3 test files、8 tests が成功。 |
| `docker compose exec -T backend npm run smoke:api` | 0 | Login、validation、CRUD、search、processed event、S3 upload/download/delete、logout が成功。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml build e2e` | 0 | pin 済み Playwright container を build。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e npm run typecheck` | 0 | Playwright container 内の TypeScript 検査が成功。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e` | 0 | Compose frontend を対象に Playwright container 内で E2E 9 ケースすべてが成功。 |
| `git diff --check` | 0 | whitespace error なし。 |

最初の GitHub Actions run [52060757872](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52060757872) は backend typecheck、frontend build、Compose validation、Compose startup に成功したが、固定 seed command が `tsx src/seed.ts` 以外の出力を 6 分以上返さずキャンセルされた。workflow では任意の共有 seed fixture を実行しない。認証には Compose から渡す資格情報を使い、E2E test はケースごとの一意なデータを作成して認証済み API から削除する。Backend Vitest と API smoke もそれぞれ独自のデータを作成する。

次の run [52061886905](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52061886905) は backend typecheck、frontend build、Compose validation/startup、失敗成果物の upload に成功したが、Backend Vitest で 8 件中 4 件が DynamoDB 依存の呼び出し中に 40 秒で timeout して失敗した (`TC-009`、`TC-013/014`、`TC-015`、`TC-008`)。残り 4 件は成功した。API smoke、Playwright container build、E2E typecheck、E2E は skip された。別の Markdown links check [52061886916](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52061886916) は成功した。

診断 run [52062581221](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52062581221) で原因を確認した。DynamoDB Local が `./data/shared-local-instance.db` に対して SQLite error `[14] unable to open database file` を繰り返し記録した。hosted runner 上に mount される `.local/dynamodb` directory の所有権では DynamoDB Local container user (`1000:1000`) が書き込めなかった。CI では Compose 起動前に directory を作成し、container user に所有権を割り当てる。

CI 失敗後、同じローカルコマンド `docker compose run --rm backend npm test` を再実行し、8 tests すべてが成功した (終了 status 0)。失敗時の収集対象に DynamoDB Local と AWS Emulator の log も追加された。

最初の全 green PR run [52063191021](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063191021) は commit `643d1c9aabfd062d12ddb116dc57266be014f010` を検証し、workflow の全 step に成功した。backend typecheck と Vitest (8/8)、frontend build、Compose validation/startup、API smoke、Playwright container build/typecheck、E2E (`TC-018`–`TC-026`、9/9、失敗/skip 0) が成功した。成果物 upload と Compose teardown も成功した。ダウンロード可能な `e2e-evidence-52063191021-1` artifact を確認し、`junit.xml` と `html-report/index.html` が含まれていた。別の Markdown links check [52063190966](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063190966) も成功した。

この実行結果の記録後、PR head run [52063667373](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063667373) は commit `f400d3e2a21c352ef1fa2942be282821509ce5a7` を検証し、workflow の全 step に成功した。ダウンロード可能な `e2e-evidence-52063667373-1` artifact を確認し、`junit.xml` と `html-report/index.html` が含まれていた。併せて実行された Markdown links check [52063667332](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063667332) も成功した。

## 失敗、修正、未検証範囲

- 最初の E2E image build は overlay の相対 build context が repository 外 (`/home/tests`) を指したため失敗した。overlay は repository root を context として使い、artifact path を明示的に対応付けるよう修正した。
- 最初の runner は `http://frontend:5173` への要求で Vite の host validation から HTTP `403` を受けた。runner は frontend container の network namespace を共有して `http://localhost:5173` に接続するよう変更した。アプリケーションファイルは変更していない。
- 最初の PR workflow run は任意の `npm run seed` step で `tsx src/seed.ts` の開始後 6 分以上停止し、キャンセルされた。Vitest、smoke、E2E には到達しなかった。固定 seed task は認証やテスト setup に不要なため、CI は共有 fixture ではなく環境提供資格情報と、テストごとの分離されたタスク作成/cleanup を使うよう変更した。
- 次の PR workflow run では DynamoDB 依存の backend test 4 件が 40 秒 timeout で失敗した。同じ backend suite はローカルで成功していた。診断 run で、mount された data directory の所有権が container user と合わず DynamoDB Local が SQLite database に書き込めないことを確認した。CI は起動前に directory を準備する。失敗した run では API smoke と E2E が skip された。
- 続く PR run は workflow の全 step に成功し、CI で E2E 9 ケースすべての成功を確認した。
- 最初の並行 browser run はローカル Compose 環境に過負荷を与え、9 ケース中 5 ケースが失敗した。失敗 screenshot、video、Trace、JUnit 出力は session 証跡 directory に保持した。suite は worker 1 つで実行するよう変更した。その後の失敗では、編集時に消える見出しに依存した edit-form locator、非同期検索応答の競合、1 文字タイトルの task locator 衝突も判明し、修正した。
- 境界値の反復で test helper の問題が判明した。無効な空白タイトルを作成成功 assertion のある helper に渡していたこと、上限超過として生成したタイトルが 41 文字に過ぎなかったこと。suite に有効送信用と送信のみ用の helper を分け、121 文字のタイトルを明示的に作成するよう変更した。アプリケーション動作や仕様上の期待結果は変更していない。
- 認可 assertion は当初 timestamp と添付メタデータを含む API 応答全体を比較していた。拒否操作後に仕様で定めたタイトル/説明の値のみを比較するよう変更した。
- ローカル database volume を再利用し、既存 seed task の `eventStatus=failed` が確認されたが、E2E fixture としては使用しなかった。E2E 作成レコードはすべて一意な識別子を使い、成功時の cleanup を確認し、database volume は削除していない。
- 対象外: 独立した第 2 アカウントのログイン/provisioning、性能、アクセシビリティ監査、browser matrix、本番 AWS/IAM セキュリティ、再試行/DLQ/冪等性、部分障害回復。TD-004 の未決事項を参照。
