# 変更分析

- 変更要求 ID: `CR-007`
- 起点 Issue: [#16](https://github.com/kamn-sap/web-app-qe-poc/issues/16)
- 依頼: リポジトリ内に残る英語の成果物を日本語化する
- 依頼者: User
- 日付: 2026-12-29
- 状態: 草案 — 人間レビュー前
- テスト設計: [TD-011](../test-design/cr-007-test-design.md)

## 背景と問題

Issue フォーム、Skills の frontmatter、テンプレート、`docs/` およびルート文書には英語の説明文が残っている。これらを日本語で統一し、起票・開発・レビュー時に文書を読みやすくする。

## 変更内容と受入基準

- `.github/ISSUE_TEMPLATE/change-request.yml` の利用者に表示される名前、説明、項目ラベル、説明、プレースホルダーを日本語化する。
- `.github/skills/*/SKILL.md` 6件すべての frontmatter `description`、`templates/*.md` の英語の見出し・説明・プレースホルダーを日本語化する。
- `docs/`、`README.md`、`AGENTS.md`、`.github/copilot-instructions.md` に残る英語の説明文を日本語化する。
- 識別子、パス、コード、コマンド、YAML キー、frontmatter の `name`、Issue タイトル prefix `[Change] `、Issue の `labels` 値は変更しない。技術用語は既存文書の用語に合わせ、必要な場合は英語のまま残す。
- Issue #16 の受入基準に従い、Issue フォーム、6件の Skill description、テンプレートの日本語表示を確認し、`docs-check` / `test` 相当の検査で既存の動作を損なっていないことを確認する。

## トレーサビリティと影響

- 関連要件 (`REQ-*`): 該当なし。文書の言語を変更する要求であり、アプリケーション要件は変更しない。
- 関連機能 (`FUNC-*`): 該当なし。アプリケーションの機能・振る舞いは変更しない。
- 対象品質観点 (`QV-*`): `QV-029`（分析可能性）、`QV-030`（変更容易性）、`QV-031`（テスト容易性）。
- 対象成果物: Issue フォーム、Skills 6件、全テンプレート、`docs/` の英語記述、`README.md`、`AGENTS.md`、`.github/copilot-instructions.md`。
- 変更しないもの: 識別子、ファイル名・パス、コード、コマンド、YAML キー、frontmatter の `name`、Issue prefix と labels、アプリケーション/API/データ/アーキテクチャの動作。
- 回帰確認領域: YAML/frontmatter の構造、Markdown のリンク、コマンド・コード例、追跡 ID、既存テストと Docker Compose 構成。

## 未解決の質問と制約

未解決の質問はない。受入基準と保持対象は Issue #16 および依頼文に指定されている。翻訳では既存文書の意味と承認済み仕様を変えず、識別子・機械可読なキー・実行可能な例を保持する。

## 検証方針

- 実装前に作成した [TD-011](../test-design/cr-007-test-design.md) に従い、対象範囲の日本語化と保持対象を確認する。
- 文書リンク検査と `test` 相当の検査を Docker Compose 経由で実行し、正確なコマンドと結果を実行記録に残す。
- Docker Compose で実行できない検査があれば、未実行として理由を記録し、成功扱いにしない。
- Markdown 差分を確認し、文書化されていない振る舞いを追加していないことを確認する。
