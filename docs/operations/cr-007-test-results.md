# CR-007 テスト実行結果

- 実行結果 ID: `TR-011`
- 実行日: 2026-12-29
- 変更要求 / Issue: `CR-007` / [#16](https://github.com/kamn-sap/web-app-qe-poc/issues/16)
- 環境・バージョン: Linux、Docker 29.6.0、Docker Compose v5.1.4
- PR CI 検証対象 commit: `0484a7bb3c12aa91cc57e1bca2df38274c3ab475`
- テスト設計: [TD-011](../test-design/cr-007-test-design.md)

| テスト ID (`TC-*`) | 状態（成功 / 失敗 / 未実行） | 実際の結果 | 証跡へのリンク |
| --- | --- | --- | --- |
| `TC-059` | 成功 | 対象の Issue フォーム、6件の Skill description、templates、`docs/`、README を確認し、利用者向け説明を日本語化した。標準の品質分類名、技術用語、コード・コマンドは保持した。最終的な文体・用語の承認は人間レビュー待ち。 | 本変更の差分 |
| `TC-060` | 成功 | Issue title prefix `[Change] `、`change-request` label、Skill の frontmatter `name`、識別子、パス、コード、コマンド、YAML キーを差分で確認した。Markdown リンク検査は成功。 | 本変更の差分、下記リンク検査 |
| `TC-061` | 成功 | backend 回帰テスト 5ファイル / 24テストが成功。PR CI の backend typecheck、frontend build、API smoke、performance baseline、Playwright E2E も成功。 | 下記 backend テスト、[Test workflow](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52516528149) |

## 検査

| 正確なコマンド / 確認内容 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `docker compose -f compose.yaml -f compose.docs-check.yaml run --rm docs-check --no-progress --exclude-path 'node_modules' '**/*.md'` | 0 | 成功 | Markdown link check: 467 total、110 unique、0 errors |
| `docker compose -p cr007-test -f compose.yaml -f compose.cr007-test.yaml run --rm backend npm test` | 0 | 成功 | 5ファイル、24テスト成功 |
| `git diff --check` | 0 | 成功 | 空白エラーなし |
| GitHub Actions `Test` workflow（PR head `0484a7bb3c12aa91cc57e1bca2df38274c3ab475`） | 0 | 成功 | Backend typecheck、Frontend build、Compose validation、Backend Vitest、API smoke、API performance baseline、E2E typecheck、Playwright E2E が成功。[実行記録](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52516528149) |
| GitHub Actions `Docs check` / `Markdown links` | 0 | 成功 | [実行記録](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52516528111) |
| GitHub Pages workflow `build` / `deploy` | build: 0、deploy: skipped | build: 成功、deploy: 未実行 | PR 上の Pages portal 検査・artifact 作成は成功。deploy は PR では実行されない。[実行記録](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52516528039) |

## 失敗・差異・未検証の範囲

### 初回リンク検査

- `docker compose -f compose.yaml -f compose.docs-check.yaml run --rm --no-deps docs-check` は終了コード 2。`node_modules` 内の Markdown と到達不能な外部リンクも検査対象となり、リンクエラーが発生した。
- `docker compose -f compose.yaml -f compose.docs-check.yaml run --rm docs-check --no-progress --exclude-path '**/node_modules/**' '**/*.md'` は終了コード 2。`--exclude-path` の値が正規表現として解析できなかった。
- `node_modules` を正規表現 `node_modules` で除外した上記の成功コマンドで再実行し、467件中467件の確認、110件の固有リンク、エラー0件となった。

### 初回 backend 回帰実行

- Compose 起動時に host port 8000 が使用中で起動に失敗したため、分離した `cr007-test` project で host port の公開を無効にした。
- `docker compose -p cr007-test -f compose.yaml -f compose.cr007-test.yaml run --rm --no-deps --entrypoint npm backend test` は終了コード 1、18 failed / 6 passed。サービスの entrypoint を上書きし、AWS Emulator の接続設定がロードされない状態で実行した。
- `docker compose -p cr007-test -f compose.yaml -f compose.cr007-test.yaml run --rm backend npm test` は終了コード 1、17 failed / 7 passed。DynamoDB Local のデータ領域に書き込めず、`unable to open database file` が発生した。
- DynamoDB Local のデータ領域を UID/GID 1000 で書き込み可能な一時領域に変更し、通常のサービス entrypoint を通して再実行した結果、5ファイル / 24テストが成功した。
- 初回失敗の完全なログファイルは保存していない。上記の件数とエラーは実行時に観測した出力に基づく記録であり、未保存ログへのリンクはない。

### 未実行・未検証

- frontend build、typecheck、E2E を含む GitHub Actions の `Test` workflow と Markdown links 検査は PR CI で成功した。これらのローカル実行はしていない。
- GitHub Pages の deploy job は PR では実行されず、スキップされた。Pages portal の build job は成功したが、公開デプロイを検証したものではない。
- GitHub 上での Issue form 描画確認は未実行。翻訳文の自然さ・用語選択に関する最終判断は人間レビューが必要。
- 品質観点 YAML の特性名・副特性名は既存の標準分類値と過去の検査条件を保つため英語のままとした。利用者向け説明文の日本語化とは区別している。
- backend テストはアプリケーションコードを変更していないことの回帰確認であり、文書変更を対象とする自動テストではない。
