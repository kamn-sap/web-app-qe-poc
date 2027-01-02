# CR-010 テスト実行結果

- 実行結果 ID: `TR-014`
- 実行日: 2027-01-02
- 変更要求 / Issue: `CR-010` / [#22](https://github.com/kamn-sap/web-app-qe-poc/issues/22)
- 環境・バージョン: Linux、Docker Compose、Node.js backend container
- テスト設計: [TD-014](../test-design/cr-010-test-design.md)

| テスト ID (`TC-*`) | 状態（成功 / 失敗 / 未実行） | 実際の結果 | 証跡へのリンク |
| --- | --- | --- | --- |
| `TC-070` | 成功 | Workflow のジョブ名、トリガー、paths、起動・seed・smoke コマンド、E2E Compose 非包含を静的検査した。 | [setup workflow](../../.github/workflows/copilot-setup-steps.yml) |
| `TC-071` | 成功 | Compose 起動、seed、API smoke、backend 24 tests、backend typecheck がローカルで成功した。 | [compose](../../compose.yaml) |
| `TC-072` | 成功 | E2E Compose 参照がないこと、Compose 設定の妥当性、operations の実行結果 ID が重複せず索引と一致することを確認した。失敗を隠すフォールバックは追加していない。 | [setup workflow](../../.github/workflows/copilot-setup-steps.yml)、[operations index](./README.md) |

## 検査

| 正確なコマンド / 確認内容 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `python3 - <<'PY' ...` | 0 | 成功 | `Workflow static acceptance checks passed` |
| `docker compose config --quiet` | 0 | 成功 | Compose 設定が有効 |
| `python3 .github/skills/requirements-analysis/traceability.py link-check --root .` | 0 | 成功 | `{"valid": true, "errors": []}` |
| `python3 .github/skills/requirements-analysis/traceability.py next-id TR --root docs/operations` | 0 | 成功 | 既存最大 ID `TR-013` の次として本記録に `TR-014` を割り当てた |
| operations の結果ファイルと索引の ID 一意性確認 | 0 | 成功 | すべての実行結果 ID が一意で、`README.md` の CR-010 行が `TR-014` を参照 |
| `git diff --check` | 0 | 成功 | 空白エラーなし |
| `mkdir -p .local/dynamodb` / `chmod 0777 .local/dynamodb` | 0 | 成功 | DynamoDB データディレクトリを準備 |
| `docker compose up --build -d` | 0 | 成功 | AWS Emulator、初期化、backend、worker、frontend が起動 |
| `docker compose exec -T backend npm run seed` | 0 | 成功 | seed fixture を投入 |
| `docker compose exec -T backend npm run smoke:api` | 0 | 成功 | `PASS: login, validation, task CRUD, search, event processed, S3 upload/download/delete, and logout` |
| `docker compose run --rm --no-deps backend npm test` | 0 | 成功 | 5 test files、24 tests が成功 |
| `docker compose run --rm --no-deps backend npm run typecheck` | 0 | 成功 | TypeScript 型検査完了 |
| `docker compose down --remove-orphans` | 0 | 成功 | 検証用 Compose 環境を停止・削除 |
| GitHub Actions 上での workflow 実行 | 未実行 | 未実行 | 現在の環境から GitHub-hosted runner を起動できないため未検証 |

## 失敗・差異・未検証の範囲

- ローカル検証では `docker compose up --build -d`、seed、API smoke、backend unit/integration test、typecheck を確認した。
- GitHub-hosted runner 上の workflow 実行、初回ビルド時間、setup 実行時間上限、GitHub 環境での証明書・初期化待ちは未検証である。
- Playwright E2E は setup ワークフローに含めず、`tests/e2e/compose.e2e.yaml` を参照していない。
