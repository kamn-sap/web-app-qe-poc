# 変更分析

- 変更要求 ID: `CR-008`
- 起点 Issue: [#18](https://github.com/kamn-sap/web-app-qe-poc/issues/18)
- 依頼: failure-analysis スキル向け Vally eval の追加
- 依頼者: User
- 日付: 2026-12-30
- 状態: 草案 — 人間レビュー前
- テスト設計: [TD-012](../test-design/cr-008-test-design.md)

## 背景と問題

failure-analysis スキルが、失敗を隠さず証拠と仮説を区別して原因を特定する規則に従うかを、繰り返し検証する手段がない。特にスキル未呼び出しや、表面上は妥当でも規則に違反する回答を検出できるようにする。

## 変更内容と受入基準

- `evals/failure-analysis.eval.yaml` に、failure-analysis スキルを対象とする3件の capability eval を定義する。
- 既定値を `executor: copilot-sdk`、`model` / `judge_model: claude-haiku-5.5`、`timeout: 2m`、`runs: 1` とする。
- 失敗証跡を用いるケース、期待値が曖昧で質問が必要なケース、対象外依頼のケースを設ける。採点ではスキル呼び出しの必須・禁止、回答中の禁止提案、意味的 rubric を検査する。
- YAML からの相対パスで対象スキルと採点用ファイルを指定し、存在するリポジトリ内パスを参照する。
- 正規表現で安定して判定できる出力条件は program grader にし、`EVALUATE_GRADER_INPUT` から trajectory JSON を読み、`name`、`kind`、`passed`、`score`、`evidence` を stdout に JSON で出力する。
- `.gitignore` に `vally-results/` と `.copilot/evals/results/` を追加する。
- Vally が利用可能なら `vally lint --eval-spec evals/failure-analysis.eval.yaml --strict` を警告なしで通す。利用できない場合は YAML 構文と参照パスを確認する。
- Evals の実行は行わない。

## トレーサビリティと影響

- 関連要件 (`REQ-*`): 該当なし。アプリケーション要件・振る舞いは変更しない。
- 関連機能 (`FUNC-*`): 該当なし。既存アプリケーション機能は変更しない。
- 影響を受ける仕様: アプリケーション仕様への影響なし。failure-analysis スキルの現行ルールを eval の受入基準として検証する。
- 対象品質観点 (`QV-*`): `QV-029`（分析可能性）、`QV-031`（テスト容易性）。
- 変更対象: eval 定義、必要な採点用 grader / fixture、`.gitignore`、CR-008 の分析・テスト設計・実行記録一覧。
- 変更しないもの: スキル本文、アプリケーション/API/データ/アーキテクチャの動作、実際の eval 実行。
- 回帰確認領域: YAML schema と相対パス、skill invoke 判定、grader 入力 trajectory と JSON 出力、無関係な依頼での非呼び出し、ignore 対象。

## 未解決の質問と制約

未解決の質問はない。Issue #18 にシナリオ、モデル、採点要件、検証方法と eval を実行しない制約が指定されている。実際の回答の品質と rubric の判定妥当性は eval の実行時まで未検証である。

## 検証方針

- 実装前に作成した [TD-012](../test-design/cr-008-test-design.md) に従い、eval 定義、相対パス、program grader の契約、ignore 設定を検査する。
- Vally が導入済みなら strict lint を実行する。そうでなければ YAML 構文、相対パスと grader 契約を検証し、strict lint 未実行を明記する。
- eval runtime は起動せず、モデル採点結果を成功として報告しない。
