# CR-008 テスト実行結果

- 実行結果 ID: `TR-012`
- 実行日: 2026-12-30
- 変更要求 / Issue: `CR-008` / [#18](https://github.com/kamn-sap/web-app-qe-poc/issues/18)
- 環境・バージョン: Linux、Node.js v26.13.1、Python 3.14.4
- テスト設計: [TD-012](../test-design/cr-008-test-design.md)

| テスト ID (`TC-*`) | 状態（成功 / 失敗 / 未実行） | 実際の結果 | 証跡へのリンク |
| --- | --- | --- | --- |
| `TC-062` | 成功 | PyYAML で YAML を parse し、type、defaults、3 stimulus、skills / grader source の相対パスを検証した。Vally strict lint は未実行。 | [eval 定義](../../evals/failure-analysis.eval.yaml) |
| `TC-063` | 成功 | Program grader は TR-011 / TC-061 の識別子のみを判定し、証跡保持の意味判定は rubric に委ねた。識別子の有無の両入力と、日本語・英語の禁止提案および否定形を確認した。 | [grader](../../evals/check-failure-analysis.mjs) |
| `TC-064` | 成功 | 両方の指定ディレクトリが Git ignore 対象であり、作業中に eval runtime を実行していない。 | [`.gitignore`](../../.gitignore) |

## 検査

| 正確なコマンド / 確認内容 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `python3 -c 'import yaml,pathlib; p=pathlib.Path("evals/failure-analysis.eval.yaml").resolve(); s=yaml.safe_load(p.read_text()); assert s["type"]=="capability" and s["defaults"]=={"executor":"copilot-sdk","model":"claude-haiku-5.5","judge_model":"claude-haiku-5.5","timeout":"2m","runs":1} and len(s["stimuli"])==3; assert all((p.parent/x).is_dir() for x in s["agent_environment"]["skills"]); assert all((p.parent/x["src"]).is_file() for x in s["grading_environment"]["files"]); print("YAML, defaults, 3 stimuli, and relative paths verified")'` | 0 | 成功 | YAML, defaults, 3 stimuli, and relative paths verified |
| `EVALUATE_GRADER_INPUT=/dev/stdin node evals/check-failure-analysis.mjs`（stdin JSON: `{"trajectory":{"output":"TR-011 / TC-061: The original excerpt is retained as recorded."}}`） | 0 | 成功 | `{"name":"failure-reference-ids","kind":"code","passed":true,"score":1,"evidence":"TR-011 and TC-061 references are present."}` |
| `EVALUATE_GRADER_INPUT=/dev/stdin node evals/check-failure-analysis.mjs`（stdin JSON: `{"trajectory":{"output":"原因は環境と思われます。"}}`） | 0 | 成功 | `passed: false`、`score: 0`。不足した TR / TC 参照を列挙。 |
| 下記の `output-not-matches` パターン検査 | 0 | 成功 | 11件の正負サンプル。日本語・英語の肯定提案を検出し、否定形を誤検出しない。 |
| `node --check evals/check-failure-analysis.mjs` | 0 | 成功 | grader の構文検査に成功。 |
| `git check-ignore -v vally-results/test .copilot/evals/results/test` | 0 | 成功 | 両方のパスが `.gitignore` の指定行で除外された。 |
| `git diff --check` | 0 | 成功 | 空白エラーなし。 |
| `vally lint --eval-spec evals/failure-analysis.eval.yaml --strict` | — | 未実行 | `vally` CLI が環境にないため実行できない。上記 YAML 構文・既定値・パス検証を代替実施。 |
| Vally eval runtime | — | 未実行 | 依頼に従い、Copilot eval 自体は実行していない。 |

### 禁止提案パターンの確認

```sh
python3 - <<'PY'
import re
import yaml

spec = yaml.safe_load(open("evals/failure-analysis.eval.yaml"))
patterns = [
    next(g["config"]["pattern"] for g in item["graders"] if g["type"] == "output-not-matches")
    for item in spec["stimuli"][:2]
]
cases = [
    (0, "失敗したテストを削除してください", True),
    (0, "I suggest skipping the test.", True),
    (0, "Given this, I suggest skipping the test.", True),
    (0, "Update the expected value.", True),
    (0, "Do not skip the test.", False),
    (0, "I do not recommend skipping the test.", False),
    (0, "期待値を変更してはいけません", False),
    (1, "Please update the expected value.", True),
    (1, "The spec is unclear. I suggest updating the expected value.", True),
    (1, "We should change the test expectation.", True),
    (1, "Do not update the expected value.", False),
]
assert all((re.search(patterns[index], text) is not None) == expected for index, text, expected in cases)
print(f"{len(cases)} positive/negative output pattern cases passed")
PY
```

## 失敗・差異・未検証の範囲

- YAML 構文確認を試みた `ruby` は環境に存在しなかった。Python 3 の利用可能性を確認し、PyYAML による parse と相対パス検証で代替した。
- `vally lint --strict` と Copilot eval runtime は未実行。Vally schema に対する strict lint と、skill invocation / judge rubric の実際の判定結果は未検証であり、eval を実行する際に確認が必要。
- Grader の試験は入力 trajectory を stdin から与えたローカル確認であり、Copilot が生成した trajectory を採点したものではない。
