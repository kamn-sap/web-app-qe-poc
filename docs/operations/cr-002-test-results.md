# テスト実行結果

- 結果 ID: `TR-006`
- 実行日: 2026-12-28 (JST)
- 改修要件: `CR-002`
- テスト設計: [TD-006](../test-design/cr-002-test-design.md)
- 変更分析: [CR-002](../requirements/change-analysis-cr-002.md)
- 実行環境: Linux、Docker 29.6.0、Docker Compose 5.1.4、backend Node.js 26、Playwright 1.56.1
- 対象 SHA: `ea006ee`（CR-002 の実装・テストを含むコミット。ローカル検証はコミット直前の同一ソースツリーで実施）

## テストケース結果

| テスト ID | 状態 | 実結果 | 証跡 |
| --- | --- | --- | --- |
| `TC-033` | ✅ 成功 | 4種類すべての許可 Content-Type でアップロードでき、metadata とダウンロード内容・Content-Type が一致。 | backend Vitest、`backend/test/task-api.test.ts` |
| `TC-034` | ✅ 成功 | 5 MiBちょうどをアップロードでき、サイズ metadata とダウンロード内容が一致。 | backend Vitest |
| `TC-035` | ✅ 成功 | 5 MiB+1 byte は `400`。S3 SDK 呼び出しと添付 metadata 追加なし。 | backend Vitest |
| `TC-036` | ✅ 成功 | `application/octet-stream` は `400`。S3 SDK 呼び出しと添付 metadata 追加なし。 | backend Vitest |
| `TC-037` | ✅ 成功 | ブラウザーで非許可 Content-Type を拒否し、エラー表示と添付未登録を確認。 | Playwright report、`tests/e2e/artifacts/` |
| `TC-038` | ✅ 成功 | 添付が残った状態でタスクを削除すると、タスクと対応する S3 object が削除される。 | backend Vitest / AWS Emulator integration |
| `TC-039` | ✅ 成功 | backend 全18件と E2E 全11件を実行。既存 `TC-018`〜`TC-032` を含み、失敗・skip なし。 | 下記 backend / E2E コマンド |

## 実行チェック

| 正確なコマンド / 確認 | 終了コード | 結果 | 出力・証跡 |
| --- | --- | --- | --- |
| `docker compose config --quiet && docker compose up --build --detach` | 0 | ✅ 成功 | Compose 設定検査とアプリ/E2E 依存サービス起動。 |
| `docker compose run --rm --no-deps --entrypoint npm backend run typecheck` | 0（修正後） | ✅ 成功 | TypeScript 型検査。初回はテスト用 response parser の型不一致で失敗し、修正後に成功。 |
| `docker compose run --rm --no-deps backend npm test -- test/task-api.test.ts` | 0（修正後） | ✅ 成功 | 8件成功。添付 API、サイズ境界、TC-038 を含む。 |
| `docker compose run --rm --no-deps --entrypoint npm backend run typecheck && docker compose run --rm --no-deps backend npm test` | 0 | ✅ 成功 | Backend 4 files / 18 tests passed。 |
| `docker compose build backend && docker compose up --force-recreate --detach backend worker && docker compose exec -T backend npm run smoke:api` | 0 | ✅ 成功 | login、validation、task CRUD/search、processed event、S3 upload/download/delete、logout。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml build e2e` | 0 | ✅ 成功 | Playwright container build。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm --no-deps e2e npm run typecheck` | 0 | ✅ 成功 | E2E TypeScript 型検査。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm --no-deps e2e` | 0 | ✅ 成功 | 11件成功（既存 `TC-018`〜`TC-032`、追加 `TC-037` を含む）。 |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | ✅ 成功 | TypeScript/Vite production build。 |
| `docker compose config --quiet && python3 -c 'import yaml; d=yaml.safe_load(open("docs/architecture/api-specification-v1.0.yaml")); op=d["paths"]["/api/tasks/{taskId}/attachments"]["post"]; schema=d["components"]["schemas"]["Attachment"]["properties"]; assert "5 MiB" in op["description"]; assert op["requestBody"]["content"]["multipart/form-data"]["encoding"]["file"]["contentType"] == "image/png, image/jpeg, application/pdf, text/plain"; assert "5242880" in schema["size"]["description"]; assert all(mime in schema["contentType"]["description"] for mime in ["image/png", "image/jpeg", "application/pdf", "text/plain"]); print("Compose and OpenAPI YAML/CR-002 constraints validated")'` | 0 | ✅ 成功 | Compose と OpenAPI YAML 構文・添付契約の検証。 |
| `git diff --check` | 0 | ✅ 成功 | whitespace error なし。 |
| GitHub Actions `test` | 0 | ✅ 成功 | PR #6、`ea006ee`。 [workflow run](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52293680811) |
| GitHub Actions `Markdown links` | 0 | ✅ 成功 | PR #6、`ea006ee`。 [workflow run](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52293680970) |
| GitHub Actions `test` | 0 | ✅ 成功 | PR #6、`376c702`（実行時間 2m57s）。[workflow run](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52294383867) |
| GitHub Actions `Markdown links` | 0 | ✅ 成功 | PR #6、`376c702`（実行時間 6s）。[workflow run](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52294383889) |

## 失敗・修正履歴と未検証事項

| 試行 / ケース | 観測した失敗 | 原因と修正 / 再確認 |
| --- | --- | --- |
| 初回 backend typecheck | response parser の引数型が Supertest の型と一致せず `TS2345`。 | `SuperAgentResponse` を使う型へ修正。最終 typecheck 成功。 |
| 初回 `TC-034` | 5 MiBちょうどが `400` (`LIMIT_FILE_SIZE`)。 | Multer の上限設定で指定バイト数ちょうどが拒否される挙動を実測。Multer 内部上限を契約値+1 byte にし、契約値超過を引き続き拒否する設定へ変更。`TC-034` 成功、`TC-035` も `400` 成功。 |
| 初回 E2E `TC-025` / `TC-026` | S3 upload が `503`、イベントが `failed`。Playwright の screenshot/video/trace と error context を `tests/e2e/artifacts/` に保持。 | Worker/backend ログに AWS Emulator の自己署名証明書エラーを確認。Compose の Emulator 初期化が credential/CA を更新した後に backend/worker が古い証明書状態のまま動いていた。両サービスを再作成し、E2E は `--no-deps` で実行。11件成功。 |
| 初回 API smoke | `application/octet-stream` fixture が新しい allowlist により `400`。 | smoke fixture を `text/plain` に更新。再実行成功。 |
| OpenAPI 検証スクリプト初回 | 検証式が `Attachment.size` の階層を誤り `KeyError`。 | 実装・仕様の失敗ではなく検証式の誤り。`properties.size` / `properties.contentType` に修正して再実行し成功。 |

- 証跡の正確性: 上記の失敗は履歴から削除していない。再実行の最終成功と分けて記録した。
- Content-Type は multipart part の申告値のみを検証する。ファイル署名との一致、Content-Type パラメーター/大小文字の扱い、既存添付の将来的な方針は未決定であり、[CR-002](../requirements/change-analysis-cr-002.md) の判断待ち。
- PR #6 の `ea006ee` とレポート更新コミット `376c702` で必須 CI の `test` と `Markdown links` が成功。人間レビュー・承認は未完了。マージは行っていない。
