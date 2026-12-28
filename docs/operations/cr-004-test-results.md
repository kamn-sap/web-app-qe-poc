# CR-004 テスト実行結果

- 結果 ID: `TR-008`
- 実行日: 2026-12-29
- 変更要求: `CR-004`
- テスト設計: [TD-008](../test-design/cr-004-test-design.md)
- 変更分析: [CR-004](../requirements/change-analysis-cr-004.md)
- ステータス: ローカル検証、PR CI、artifact取得確認済み。人間レビュー待ち。

## テスト環境

- 既存環境に影響しない専用 Docker Compose project、専用ポート、専用 DynamoDB データディレクトリを使用。
- DynamoDB Local、AWS Emulator、Backend、Frontend を起動し、Playwright コンテナで Chromium E2E を実行。
- `E2E_VIDEO` の既定モードと `on` モードを別の artifact ディレクトリで実行。

## テストケース結果

| テスト ID (`TC-*`) | 状態 | 実結果 | 証跡 |
|---|---|---|---|
| `TC-046` | ✅ 合格 | `GET /api/tasks` と `POST /api/tasks` を各50回、逐次測定。2回の観測で p95 は一覧 35.77〜43.91 ms、登録 80.54〜137.27 ms。 | 下記性能結果、`api-performance.log` |
| `TC-047` | ✅ 合格 | 登録要求は全て成功し、スクリプトが生成したタスクを cleanup。登録時間は永続化・キュー投入を含む。 | 下記性能結果 |
| `TC-048` | ✅ 合格 | ログイン画面とタスク1件を表示した一覧画面で、axe の WCAG 2.0/2.1 A/AA 検査に未抑制違反なし。 | Playwright E2E: 13/13 合格 |
| `TC-049` | ✅ 合格 | 既定モードは13/13合格、動画0件。`E2E_VIDEO=on` は13/13合格、13テストディレクトリにWebM 15件。CI video artifactを実際にダウンロードし、15件ともWebM形式と確認。 | [CI run](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52363185795)（artifact名: `e2e-videos-52363185795-1`） |
| `TC-050` | ✅ 合格 | 初回Markdown link checkではartifact直リンク3件が404。公開workflow runへのリンクに修正し、最新headでMarkdown links checkが成功。 | [修正後CI run 52364907439](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52364907439) |

### 性能結果と閾値案

| 実行 | Endpoint | サンプル | p50 | p95 | 最大 |
|---|---|---:|---:|---:|---:|
| 1回目 | `GET /api/tasks` | 50 | 23.59 ms | 43.91 ms | 52.76 ms |
| 1回目 | `POST /api/tasks` | 50 | 70.00 ms | 137.27 ms | 288.31 ms |
| CI同等コマンド | `GET /api/tasks` | 50 | 16.13 ms | 35.77 ms | 71.16 ms |
| CI同等コマンド | `POST /api/tasks` | 50 | 59.40 ms | 80.54 ms | 230.26 ms |
| GitHub Actions run 52363185795 | `GET /api/tasks` | 50 | 5.53 ms | 9.89 ms | 12.87 ms |
| GitHub Actions run 52363185795 | `POST /api/tasks` | 50 | 11.83 ms | 15.91 ms | 16.63 ms |

**レビュー提案（未承認・CI合否には不使用）:** 50サンプルの2回で観測した最も高い p95 の約2倍を切り上げ、一覧 API の p95 を100 ms以下、登録 API の p95 を300 ms以下とする案です。登録の最大値は288.31 msだったため、外れ値を含む負荷・環境の追加計測が必要です。今回の逐次・単一利用者・ローカル emulator の測定だけでは SLA、同時負荷、CPU/メモリ、容量を判断できません。目標・負荷条件の承認までは閾値を merge gate にしません。

## 実行コマンドと結果

以下は専用 Compose project（`web-app-qe-poc-cr004`）とセッション内 override を使用した実行です。override はポート・データ・artifact の分離だけを設定しています。

| 正確なコマンド / 確認 | 終了コード | 結果 |
|---|---:|---|
| `docker run --rm --entrypoint npm web-app-qe-poc-cr004-e2e run typecheck` | 0 | E2E TypeScript 検査成功 |
| `docker run --rm --entrypoint npm web-app-qe-poc-cr004-backend run typecheck` | 0 | Backend TypeScript 検査成功 |
| `docker compose -p web-app-qe-poc-cr004 -f compose.yaml -f tests/e2e/compose.e2e.yaml -f /home/coco/.copilot/session-state/17ae7b24-3608-4dd9-bc82-b090acbc7cc9/cr004-compose.override.yaml run --rm backend npm test` | 0 | Vitest 22/22 合格 |
| `docker compose -p web-app-qe-poc-cr004 -f compose.yaml -f tests/e2e/compose.e2e.yaml -f /home/coco/.copilot/session-state/17ae7b24-3608-4dd9-bc82-b090acbc7cc9/cr004-compose.override.yaml run --rm --no-deps frontend npm run build` | 0 | Vite production build 成功 |
| `docker compose -p web-app-qe-poc-cr004 -f compose.yaml -f tests/e2e/compose.e2e.yaml -f /home/coco/.copilot/session-state/17ae7b24-3608-4dd9-bc82-b090acbc7cc9/cr004-compose.override.yaml run --rm --no-deps -e E2E_VIDEO=off e2e` | 0 | Playwright 13/13 合格、動画0件 |
| `docker compose -p web-app-qe-poc-cr004 -f compose.yaml -f tests/e2e/compose.e2e.yaml -f /home/coco/.copilot/session-state/17ae7b24-3608-4dd9-bc82-b090acbc7cc9/cr004-compose.override.yaml run --rm --no-deps -e E2E_VIDEO=on e2e` | 0 | Playwright 13/13 合格、15個の WebM を確認 |
| `docker compose -p web-app-qe-poc-cr004 -f compose.yaml -f tests/e2e/compose.e2e.yaml -f /home/coco/.copilot/session-state/17ae7b24-3608-4dd9-bc82-b090acbc7cc9/cr004-compose.override.yaml exec -T backend npm run smoke:api` | 0 | login、validation、CRUD/search、event processed、S3 upload/download/delete、logout 合格 |
| `docker compose -p web-app-qe-poc-cr004 -f compose.yaml -f tests/e2e/compose.e2e.yaml -f /home/coco/.copilot/session-state/17ae7b24-3608-4dd9-bc82-b090acbc7cc9/cr004-compose.override.yaml exec -T backend node scripts/performance-smoke.mjs` | 0 | 上表のCI同等コマンド測定。JSONに生サンプルを出力 |
| `docker compose -p web-app-qe-poc-cr004 -f compose.yaml -f tests/e2e/compose.e2e.yaml -f /home/coco/.copilot/session-state/17ae7b24-3608-4dd9-bc82-b090acbc7cc9/cr004-compose.override.yaml config --quiet` | 0 | Compose設定 valid |
| GitHub Actions `test` run 52364050580 | 0 | 成功 |
| GitHub Actions `Markdown links` run 52364050353 | 失敗 | [失敗ログ](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52364050353)。lycheeが追加されたartifact直リンク3件を404と判定 |
| GitHub Actions `Markdown links` run 52364907439 | 0 | [修正後のMarkdown links check](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52364907439) 成功 |
| GitHub Actions `test` run 52364907668 | 0 | [最新headのtest workflow](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52364907668) 成功 |
| GitHub CLIから `e2e-videos-52363185795-1` をセッション内へダウンロード | 0 | 15 WebMを取得し、`file` で全件WebM形式と確認。artifactは2026-12-31まで保持 |
| GitHub CLIから `e2e-evidence-52363185795-1` をセッション内へダウンロード | 0 | `api-smoke.log`、`api-performance.log`、JUnit、HTML reportを取得。14日保持 |

`E2E_VIDEO=on` で得た15個の動画ファイルは `file` により全て WebM と確認しました。13テストよりファイル数が多いのは、テスト内の追加ブラウザーコンテキストも録画するためです。API smoke の stdout/stderr と終了コードを保存する方式を採用し、対話操作を含まない smoke に端末録画は追加しません。

CI API smoke log にも `PASS: login, validation, task CRUD, search, event processed, S3 upload/download/delete, and logout` が記録されています。CI performance log は上表のGitHub Actions測定値と各50件の生サンプルを含みます。

## 失敗・逸脱・未検証事項

- 初回の隔離 Compose 起動時、既存サービスが使用中のホストポート8000と競合しました。稼働中サービスは変更せず、Compose override のポート置換で分離後、全検査を実行しました。
- `Markdown links` の失敗は文書リンクの問題として分類。lychee v0.24.2 は合計325リンク中322件を成功、認証必須のartifact直リンク3件を404と判定しました（run 52364050353）。`gh run download` では両artifactを取得できており、artifact自体の欠落ではありません。
- 失敗したartifact直リンクは、lycheeがアクセスできるActions runページへのリンクに変更し、artifact名を併記しました。修正後のMarkdown check（run 52364907439）とtest workflow（run 52364907668）は成功。初回失敗の証跡も保持しています。
- CI video / evidence artifactはGitHub CLIで取得済みです。
- axe は指定ルールセットの自動スクリーニングです。支援技術、キーボード操作、手動評価、正式なWCAG適合判定は未実施です。
- 性能目標と負荷条件、アクセシビリティの正式な適合範囲・対象環境はレビュー判断待ちです。
