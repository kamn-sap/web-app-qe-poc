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
| `TC-062` | Eval の defaults、3 stimulus、grader 設定が Issue #18 の条件に一致し、skills / files の相対パスが実在する | 該当なし | `QV-029`, `QV-031` | 静的解析 | 高 |
| `TC-063` | Program grader が trajectory input から禁止提案などの違反を識別し、規定 JSON を stdout に返す | 該当なし | `QV-029`, `QV-031` | 単体 | 高 |
| `TC-064` | Eval が未実行であり、指定された結果ディレクトリが Git ignore される | 該当なし | `QV-031` | 静的確認 | 中 |

### `TC-062` — Eval 定義と参照先

- 前提条件とデータ: Issue #18、failure-analysis スキル本文、Vally CLI が利用可能ならその strict schema 検査を参照する。
- 手順:
  1. Eval YAML を strict lint または YAML parser で検証する。
  2. defaults と3件の stimulus / grader 設定を確認する。
  3. YAML の相対起点から skills および採点用ファイルを解決し、すべて存在することを確認する。
- 期待結果: capability / copilot-sdk、モデル・timeout・runs、各ケースの呼び出し判定と rubric が要求どおりで、パスが実在する。利用できない Vally lint は未実行と記録し、成功扱いにしない。
- 後処理: なし。
- 証跡: lint / parser 出力、参照パス確認結果。

### `TC-063` — Program grader の契約と判定

- 前提条件とデータ: `EVALUATE_GRADER_INPUT` から読み込む、成功/違反の回答と失敗証跡を含む trajectory JSON。
- 手順:
  1. 回答が保持済みの失敗証拠を示し、禁止提案を含まない trajectory を採点する。
  2. テスト削除・skip・期待値の無断変更を提案する回答の trajectory を採点する。
  3. stdout JSON のキー、grader 名、kind、passed、score、evidence を確認する。
- 期待結果: 適合回答は合格、禁止提案の回答は不合格となり、各出力が `{name, kind, passed, score, evidence}` の形を持つ。stderr や exit status を含むエラーは成功形に隠さない。
- 後処理: 一時 trajectory ファイルを削除する。
- 証跡: 正確な実行コマンドと stdout / 終了コード。

### `TC-064` — 実行境界と ignore 設定

- 前提条件とデータ: 変更差分と `.gitignore`。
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
