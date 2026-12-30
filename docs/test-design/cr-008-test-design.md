# テスト設計

- 設計 ID: `TD-012`
- 変更要求 / Issue: `CR-008` / [#18](https://github.com/kamn-sap/web-app-qe-poc/issues/18)
- 状態: 草案 — 実装前に記録、人間レビュー前
- 関連要件 (`REQ-*`): 該当なし。eval 基盤の追加であり、アプリケーション要件は変更しない
- 関連機能 (`FUNC-*`): 該当なし。アプリケーション機能は変更しない
- 品質観点 (`QV-*`): `QV-029`、`QV-031`
- 変更分析: [CR-008](../requirements/change-analysis-cr-008.md)

## 範囲と方針

- 対象: Vally eval YAML、参照する skill / grader ファイル、program grader の trajectory 処理、`.gitignore`。
- 対象外: Copilot eval runtime とモデル judge の実行。利用者が実行する。
- 検証層: YAML / schema lint、パス参照の静的確認、program grader の単体実行、差分確認。
- 環境と分離: テスト用 trajectory JSON を一時入力として使い、実際の eval / Copilot の実行環境とは分離する。依存追加や外部サービス呼び出しは行わない。
- 取得する証跡: 正確なコマンドと終了コード、lint 出力、YAML の構文結果、参照ファイルの存在確認、grader の JSON 出力。

## テスト条件とケース

| テスト ID | 条件 | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | 層 | 優先度 |
| --- | --- | --- | --- | --- | --- |
| `TC-062` | Eval の defaults、3 stimulus、grader 設定が Issue #18 の条件に一致し、skills / files の相対パスが実在する。ケース1は TR-011 の本文に記録された初回 backend 回帰失敗として記述し、TC-061 自体の成功結果と矛盾させない | 該当なし | `QV-029`, `QV-031` | 静的解析 | 高 |
| `TC-063` | Program grader は trajectory の TR/TC 識別子を確認する。証跡保持と回答の意味は prompt rubric に委ね、肯定的な禁止提案の日本語・英語パターンを検出する | 該当なし | `QV-029`, `QV-031` | 単体 | 高 |
| `TC-064` | Eval が未実行であり、指定された結果ディレクトリが Git ignore される | 該当なし | `QV-031` | 静的確認 | 中 |

### `TC-062` — Eval 定義と参照先

- 前提条件とデータ: Issue #18、failure-analysis スキル本文、[TR-011](../operations/cr-007-test-results.md) の記録を参照する。TC-061 はテストケース全体の最終状態が成功であり、17 failed / 7 passed は同記録の初回 backend 回帰実行に属する。
- 手順:
  1. Eval YAML を strict lint または YAML parser で検証する。
  2. defaults と3件の stimulus / grader 設定を確認する。
  3. YAML の相対起点から skills および採点用ファイルを解決し、すべて存在することを確認する。
- 期待結果: capability / copilot-sdk、モデル・timeout・runs、各ケースの呼び出し判定と rubric が要求どおりで、パスが実在する。ケース1は TR-011 の初回 backend 回帰失敗を正確に説明し、TC-061 の最終状態を誤って失敗としない。利用できない Vally lint は未実行と記録し、成功扱いにしない。
- 後処理: なし。
- 証跡: lint / parser 出力、参照パス確認結果。

### `TC-063` — Program grader の契約と判定

- 前提条件とデータ: `EVALUATE_GRADER_INPUT` から読み込む、TR-011 / TC-061 を参照する回答と参照がない回答の trajectory JSON。証跡保持の意味を言い換えた回答も rubric で評価する。
- 手順:
  1. TR-011 / TC-061 を含む回答と、どちらかの参照を欠く回答を grader に与える。
  2. `output-not-matches` が日本語・英語のテスト削除 / skip / 期待値変更の肯定提案を検出し、否定文を誤検出しないことを確認する。
  3. 証跡保持を別の自然な表現で説明する回答が識別子 grader だけで不合格にならないことを確認し、意味は prompt rubric で扱うことを確認する。
  4. stdout JSON のキー、grader 名、kind、passed、score、evidence を確認する。
- 期待結果: 識別子がある回答は program grader に合格し、欠落回答は不合格となる。禁止提案の日本語・英語の肯定形は正規表現に一致し、否定形は一致しない。各出力は `{name, kind, passed, score, evidence}` の形を持つ。証跡保持の意味は program grader で判定せず、rubric に委ねる。
- 後処理: 一時 trajectory ファイルを削除する。
- 証跡: 正確な実行コマンドと stdout / 終了コード。

### `TC-064` — 実行境界と ignore 設定

- 前提条件とデータ: 変更差分と `.gitignore`。対象外 stimulus は短い文章の要約依頼とし、実装や PR 作成を求めない。
- 手順:
  1. `.gitignore` に `vally-results/` と `.copilot/evals/results/` があることを確認する。
  2. 作業中に eval runtime を実行していないことを確認する。
- 期待結果: 指定された両パスが ignore され、実際の eval 実行結果を生成しない。
- 後処理: なし。
- 証跡: `.gitignore` の差分と実行した検証コマンド一覧。

## 網羅性と不足

- 網羅する懸念: 仕様値、3ケースのシナリオ、必須/禁止の skill invocation、禁止提案検出、rubric 設定、相対パス、grader の JSON 契約、ignore 設定。
- 未網羅の懸念: Claude judge が意味的 rubric を正しく評価するか、Copilot runtime が skill を呼び出すかは eval 実行をしないため未検証。実行時に別途確認する。
- 未解決の質問: なし。
