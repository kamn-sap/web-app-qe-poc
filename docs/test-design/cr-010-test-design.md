# テスト設計

- 設計 ID: `TD-014`
- 変更要求 / Issue: `CR-010` / [#22](https://github.com/kamn-sap/web-app-qe-poc/issues/22)
- 状態: 草案 — 実装前に記録、人間レビュー前
- 関連要件 (`REQ-*`): 該当なし。アプリケーション要件は変更しない
- 関連機能 (`FUNC-*`): 該当なし。アプリケーション機能は変更しない
- 品質観点 (`QV-*`): `QV-029`、`QV-030`、`QV-031`
- 変更分析: [CR-010](../requirements/change-analysis-cr-010.md)
- 実行結果: [TR-014](../operations/cr-010-test-results.md)

## 範囲と方針

- 対象範囲: `.github/workflows/copilot-setup-steps.yml` のトリガー、ジョブ名、Compose セットアップ、seed、API smoke、backend テスト実行可能状態。
- 対象外: `tests/e2e/compose.e2e.yaml` を setup ワークフローで実行すること、アプリケーション/API/データ/アーキテクチャの変更、GHCR 等のイメージ事前公開。
- テスト層: 静的解析、Docker Compose 結合検証、backend 単体・型検査。
- 環境とテストデータの分離: セットアップ検証はプロジェクトの Compose ボリュームと DynamoDB データを使用し、E2E 用 Compose は起動しない。失敗時のログと Compose 状態を証跡として保持する。
- 取得する証跡: workflow 差分、`docker compose config` 出力、起動・seed・smoke・test・typecheck のコマンドと終了コード、失敗時の Compose ログ。

## テスト条件とケース

| テスト ID | 条件 | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | 層 | 優先度 |
| --- | --- | --- | --- | --- | --- |
| `TC-070` | Workflow は存在し、ジョブ名、トリガー、paths、必要なコマンドを満たし、E2E Compose を参照しない | 該当なし | `QV-029`, `QV-030`, `QV-031` | 静的解析 | 高 |
| `TC-071` | Compose スタックが起動し、seed と API smoke が成功し、backend の test と typecheck を実行できる | 該当なし | `QV-029`, `QV-031` | 結合/単体 | 高 |
| `TC-072` | workflow の失敗時には設定済みの実行結果を隠さず、E2E が setup に含まれないこと、および operations の実行結果 ID が一意で索引と一致することを再確認する | 該当なし | `QV-029`, `QV-031` | 静的/回帰 | 中 |

### `TC-070` — Workflow 静的検査

- 前提条件とデータ: `.github/workflows/copilot-setup-steps.yml` の変更後ファイル。
- 手順:
  1. YAML を構文解析する。
  2. job 名が `copilot-setup-steps` であることを確認する。
  3. `workflow_dispatch`、`push`、`pull_request` のトリガーと、push/pull_request の paths が定義されていることを確認する。
  4. `docker compose up --build -d`、`docker compose exec -T backend npm run seed`、`docker compose exec -T backend npm run smoke:api` を確認する。
  5. `tests/e2e/compose.e2e.yaml` または `e2e` E2E compose 実行が存在しないことを確認する。
- 期待結果: すべての条件が一致し、setup が起動後検証まで完結する。E2E Compose は含まれない。
- 後処理: なし。
- 証跡: YAML parse 出力、差分、検査コマンドと終了コード。

### `TC-071` — Compose 統合・backend検査

- 前提条件とデータ: リポジトリルート、Docker と Docker Compose。既存の `.local/dynamodb` は他用途と分離するか既存 Compose 手順に従う。
- 手順:
  1. `docker compose up --build -d` を実行し、期限付きポーリングまたは Compose の `depends_on` 完了状態で起動を確認する。
  2. `docker compose exec -T backend npm run seed` を実行する。
  3. `docker compose exec -T backend npm run smoke:api` を実行する。
  4. `docker compose run --rm --no-deps backend npm test` と `docker compose run --rm --no-deps backend npm run typecheck` を実行する。
- 期待結果: すべてのコマンドが終了コード0で完了し、seed と API smoke が成功する。固定時間の待機ではなく、Compose の depends_on と起動確認を利用する。
- 後処理: 検証後に `docker compose down --remove-orphans` を実行し、失敗時もログを取得してからクリーンアップする。
- 証跡: 各コマンドの終了コード、stdout/stderr、失敗時の `docker compose logs`。

### `TC-072` — E2E除外・失敗証跡・実行結果 ID の回帰

- 前提条件とデータ: 作成した workflow と既存の `tests/e2e/compose.e2e.yaml`。
- 手順:
  1. workflow のファイル本文と step 名から E2E compose の参照を検索する。
  2. workflow に失敗時のエラーを隠す無条件のスキップや成功を偽装するフォールバックがないことを確認する。
  3. `docker compose config --quiet` を実行する。
  4. `docs/operations/` の実行結果ファイルと索引を確認し、各 `TR-*` が一意で相互に一致することを検証する。
- 期待結果: E2E compose 参照はなく、失敗コマンドの終了コードがジョブ失敗に反映され、通常 Compose 設定は妥当である。CR-009 と CR-010 の実行結果 ID はそれぞれ `TR-013` と `TR-014` で、重複せず索引に一致する。
- 後処理: なし。
- 証跡: 検索結果、`docker compose config --quiet` の終了コード、実行結果 ID と索引の照合、差分。

## 網羅性と不足

- 網羅する懸念: workflow 名と job 名、トリガー、paths、起動順、seed、smoke、backend test/typecheck、E2E 除外、失敗の可視性。
- 未網羅の懸念: GitHub-hosted runner 上での実行時間、初回ビルドが setup 上限内か、証明書と AWS Emulator 初期化待ちの実 runner 差異。これらは Issue が要求する Actions 実行で確認する。
- 未解決の質問: 初回ビルドの実行時間と GHCR 事前公開の要否。ローカル検証の範囲と GitHub Actions 実行を区別して記録する。
