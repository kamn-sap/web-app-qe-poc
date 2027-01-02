# CR-009 テスト実行結果

- 実行結果 ID: `TR-013`
- 実行日: 2027-01-02
- 変更要求 / Issue: `CR-009` / [#20](https://github.com/kamn-sap/web-app-qe-poc/issues/20)
- 環境・バージョン: Linux、Python 3、Node.js
- テスト設計: [TD-013](../test-design/cr-009-test-design.md)

| テスト ID (`TC-*`) | 状態（成功 / 失敗 / 未実行） | 実際の結果 | 証跡へのリンク |
| --- | --- | --- | --- |
| `TC-065` | 成功 | 次連番スクリプトは TD-014/TC-070/TR-013 を返し、Markdown リンク検査は node_modules を除外した状態で0件の壊れたリンクを検出した。 | 本変更の差分 |
| `TC-066` | 成功 | キーワード検索は change-analysis、仕様、quality viewpoint、過去 TR の候候補を分類し、仕様判断を行わないことを確認した。 | 本変更の差分 |
| `TC-067` | 成功 | 成功・失敗コマンドの終了コードを区別し、ログと TR 雛形を保存する単体テストが成功した。 | [ユニットテスト](../../evals/test_skill_helpers.py) |
| `TC-068` | 成功 | PR検証表レンダラーは成功・失敗・未実行をすべて保持することを確認した。 | [ユニットテスト](../../evals/test_skill_helpers.py) |
| `TC-069` | 成功 | requirements-analysis の Eval YAML、相対パス、grader構文を静的検証した。Vally strict lint と Eval runtime は未実行。 | [Eval定義](../../evals/requirements-analysis.eval.yaml)、[grader](../../evals/check-requirements-analysis.mjs) |

## 検査

| 正確なコマンド / 確認内容 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `python3 -m py_compile .github/skills/requirements-analysis/search-context.py .github/skills/requirements-analysis/traceability.py .github/skills/test-execution/run-and-record.py .github/skills/pr-reporting/render-validation.py` | 0 | 成功 | 4スクリプトの構文検査成功 |
| `python3 -m unittest evals/test_skill_helpers.py` | 0 | 成功 | 4ユニットテスト成功 |
| `python3 .github/skills/requirements-analysis/traceability.py next-id TD --root docs` | 0 | 成功 | `{"prefix":"TD","next":"TD-014","highest":"TD-013"}` |
| `python3 .github/skills/requirements-analysis/traceability.py link-check --root .` | 0 | 成功 | node_modules を除外し、壊れた成果物リンク0件 |
| `python3 -c 'import yaml, pathlib; ... requirements-analysis eval ...'` | 0 | 成功 | YAML、defaults、stimulus、相対パス検証成功 |
| `node --check evals/check-requirements-analysis.mjs` | 0 | 成功 | grader構文検査成功 |
| `git diff --check` | 0 | 成功 | 空白エラーなし |
| `vally lint --eval-spec evals/requirements-analysis.eval.yaml --strict` | — | 未実行 | Vally CLI が環境にないため未実行 |
| Vally Eval runtime / requirements-analysis skill invocation | — | 未実行 | モデル実行と judge 採点は実施していない |

## 失敗・差異・未検証の範囲

- リンク検査の初回実行では `node_modules` 内の依存パッケージ README を対象にし、多数の外部由来リンク不整合を検出した。成果物検査に不要なため、スクリプトへ `node_modules`、`.git`、仮想環境ディレクトリを除外する修正を行い、再実行で0件となった。
- `run-and-record.py` の最初のローカル試験では `-c` を含むコマンドがオプション引数として解析され失敗した。ユニットテストは `--` 区切りを使う正しい利用法で再実行し、終了コード0・7の双方を保存する正常系・異常系を確認した。
- Vally strict lint と Eval runtime は未実行。モデルが requirements-analysis skill を呼び出すか、rubric の意味判定が合格するかは未検証。
- Issue本文の `CR-007` と既存 `CR-007`（Issue #16）の重複は解決せず、変更分析では `CR-009` を採用して未解決事項として記録した。人間レビューでIssue本文または採番の訂正が必要。
