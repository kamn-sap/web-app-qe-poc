# テスト実行結果

- 実行 ID: `TR-005`
- 実行日: 2026-12-28 (JST)
- 変更要求 / PR: `CR-001` / [PR #5](https://github.com/kamn-sap/web-app-qe-poc/pull/5)
- 環境: Linux、Docker 29.6.0、Docker Compose 5.1.4、backend container の Node.js v26.15.1、Playwright 1.56.1
- 検証 commit: `ecdaef97bbd68cc0ec35f7e393e468dbf61481ad`
- 設計: [TD-005](../test-design/cr-001-test-design.md)
- 変更分析: [CR-001](../requirements/change-analysis-cr-001.md)

| テスト ID (`TC-*`) | 状態 (成功 / 失敗 / 未実行) | 実際の結果 | 証跡 |
| --- | --- | --- | --- |
| `TC-027` | 成功 | 優先度を省略すると `medium` が返され保存された。`high`、`medium`、`low` はそのまま返され保存された。 | Backend Vitest 出力、`backend/test/task-priority.test.ts` |
| `TC-028` | 成功 | 有効な優先度への更新はすべて成功した。未対応の文字列、数値、`null` は `400` で拒否され、拒否後も保存済み優先度は変わらなかった。 | Backend Vitest 出力、`backend/test/task-priority.test.ts` |
| `TC-029` | 成功 | 属性のない旧形式アイテムは `medium` として返却/表示され、絞り込み対象になった。優先度以外の編集に一括バックフィルは不要だった。 | Backend Vitest 出力、`backend/test/task-priority.test.ts` |
| `TC-030` | 成功 | 各単一優先度フィルターは一致する実効値を返した。優先度省略時は 4 件すべての fixture が返され、`search` と `priority` は AND 条件で適用された。不明・重複した優先度 query 値は `400` を返した。 | Backend Vitest 出力、`backend/test/task-priority.test.ts` |
| `TC-031` | 成功 | 未認証の絞り込み一覧は `401` を返した。認証済み一覧には所有者の一致タスクのみが含まれ、他の所有者のタスクは除外された。他タスクへの直接アクセスは `404` を返した。 | Backend Vitest 出力、`backend/test/task-priority.test.ts` |
| `TC-032` | 成功 | ブラウザーフローで既定値 `medium`、選択値、優先度の編集/表示、各フィルター、`all`、優先度変更時にテキスト検索が保持されることを確認した。 | Playwright JUnit/HTML report、`tests/e2e/artifacts/` |
| `TC-018`–`TC-026` | 成功 | CRUD、検索、入力検証、所有者認可、添付、イベントポーリングを含む既存 E2E 回帰 9 ケースがすべて成功した。 | Playwright JUnit/HTML report、`tests/e2e/artifacts/` |
| 既存 backend 回帰 | 成功 | 既存の backend 入力検証、認証、タスク API、添付/SQS、依存先障害、所有者認可のテストがすべて成功した。 | Backend Vitest 出力 |

## 検査

| 正確なコマンド / 検査 | 終了 status | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `docker compose config --quiet` | 0 | 成功 | Compose 設定は有効。 |
| `docker compose build backend frontend` | 0 | 成功 | 変更を含む backend と frontend の image を build。 |
| `docker compose up --build --detach` | 0 | 成功 | DynamoDB Local、AWS Emulator、initializer、backend、worker、frontend が起動し、health endpoint が応答。 |
| `docker compose run --rm --no-deps --entrypoint npm backend run typecheck` | 0 | 成功 | TypeScript 検査が成功。 |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | 成功 | TypeScript build と Vite production build が成功。 |
| `docker compose run --rm backend npm test` | 0 | 成功 | `TC-027`–`TC-031` を含む 4 files / 13 tests が成功。skip なし。 |
| `docker compose exec -T backend npm run smoke:api` | 0 | 成功 | Login、validation、task CRUD、search、processed event、S3 lifecycle、logout が成功。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml build e2e` | 0 | 成功 | Playwright test image を build。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e npm run typecheck` | 0 | 成功 | E2E TypeScript 検査が成功。 |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e` | 0 | 成功 | E2E 10/10 ケース (`TC-018`–`TC-026`、`TC-032`) が成功。skip なし。 |
| OpenAPI YAML parse and priority-contract assertions (`python3 -c 'import yaml; d=yaml.safe_load(open("docs/architecture/api-specification-v1.0.yaml")); assert d["info"]["version"] == "1.1.0"; assert "priority" in d["components"]["schemas"]["Task"]["required"]; assert d["paths"]["/api/tasks"]["get"]["parameters"][1]["name"] == "priority"; print("OpenAPI YAML syntax and priority contract checks passed")'`) | 0 | 成功 | YAML を解析し、priority の query/response contract assertions が成功した。 |
| `git diff --cached --check` | 0 | 成功 | commit 前に空白エラーなし。 |
| GitHub Actions `test` workflow | 0 | 成功 | PR head `9339031801aa7f18223fc0e066f79276439c111e` で成功。[実行記録 52285426111](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52285426111) |
| GitHub Actions `Markdown links` workflow | 0 | 成功 | PR head `9339031801aa7f18223fc0e066f79276439c111e` で成功。[実行記録 52285426043](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52285426043) |

## 失敗、差異、未検証範囲

- 失敗・skip・期待結果の変更を行ったテストはなく、テスト修正の反復も不要だった。
- 既存の SQS 依存先障害テストは、成功しながら想定どおり `Task creation event enqueue failed` のログを出力した。
- 必須の GitHub Actions check は両方とも PR のコード head で成功した。後続 commit は結果の記録のみを行うため、承認前にその PR check を確認すること。
- 複数値の絞り込みと優先度順の並べ替えは依頼者の判断で明示的に対象外としたため、テスト済みとは主張しない。
