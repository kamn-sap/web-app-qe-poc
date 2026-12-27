# Phase 0 テスト実行結果

- 実行結果ID: `TR-001`
- 実行日: 2026-12-27
- 変更依頼 / PR: Phase 0 残作業 / [#1](https://github.com/kamn-sap/web-app-qe-poc/pull/1)
- 環境・バージョン: Linux、Python 3.14.4、PyYAML 6.0.3
- 静的検査コミット: `faa8d5e`
- GitHub Actions 検証コミット: `f66dab9`

| テストID (`TC-*`) | 状態 | 実結果 | 証跡 |
| --- | --- | --- | --- |
| `TC-001` | pass | AGENTS と6つの docs README の存在を確認し、既存 Skill 本文が `origin/main` 版を保持していることを確認した。変更差分も目視し、依頼外の既存ファイル変更がないことを確認した。 | 下記静的検査、`git diff --check` |
| `TC-002` | pass | YAML を解析し、9特性の内訳、40件の連番ID、必須キー、許可値、空の要件配列、観点記述を確認した。 | 下記静的検査 |
| `TC-003` | pass | 6つの Skill すべてで既存本文の保持と必須4セクションを確認した。 | 下記静的検査 |
| `TC-004` | pass | workflow YAML の PR トリガー、OSS チェッカー、Markdown 対象、外部リンクも対象になる設定を確認し、PR の GitHub Actions で実行成功した。 | [Docs check run 52046268873](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52046268873) |
| `TC-005` | pass | 簡易検査で27 Markdown ファイル中の相対リンク先が存在することを確認し、PR 上の lychee 検査も成功した。 | 下記静的検査、[Docs check run 52046268873](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52046268873) |

## 検査

| 正確なコマンド / 検査 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| 下記の Python 静的検査（標準入力スクリプト） | 0 | pass | `PASS: required files, QV 9/40 and field constraints, 6 skills preserved + sections, workflow YAML, 27 Markdown files local links` |
| `git diff --check` | 0 | pass | 空白エラーなし |
| PR workflow `Docs check` / `Markdown links` | 0 | pass | [GitHub Actions run 52046268873](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52046268873)、対象コミット `f66dab9` |

## 再現コマンド

`origin/main` が取得済みのリポジトリルートで実行する。

```sh
python3 - <<'PY'
from pathlib import Path
import re
import subprocess
import yaml

expected_dirs = ['requirements', 'specifications', 'quality-model', 'test-design', 'architecture', 'operations']
assert all(Path('docs', name, 'README.md').is_file() for name in expected_dirs)
assert Path('AGENTS.md').is_file() and '.github/copilot-instructions.md' in Path('AGENTS.md').read_text(encoding='utf-8')
model = yaml.safe_load(Path('docs/quality-model/quality-viewpoints.yaml').read_text(encoding='utf-8'))
items = model['viewpoints']
expected_counts = {'Functional suitability': 3, 'Performance efficiency': 3, 'Compatibility': 2, 'Interaction capability': 8, 'Reliability': 4, 'Security': 6, 'Maintainability': 5, 'Flexibility': 4, 'Safety': 5}
counts = {name: sum(item['characteristic'] == name for item in items) for name in expected_counts}
required = {'id', 'characteristic', 'subcharacteristic', 'web_viewpoint', 'verification_method', 'applicable_condition', 'pass_criteria', 'automation', 'related_requirements'}
methods = {'静的解析', '単体テスト', 'APIテスト', '結合テスト', 'E2E', '性能テスト', 'レビュー'}
assert len(items) == 40 and counts == expected_counts
assert [item['id'] for item in items] == [f'QV-{i:03}' for i in range(1, 41)]
assert all(required <= item.keys() and item['verification_method'] in methods and item['automation'] in {'yes', 'no', 'partial'} and item['related_requirements'] == [] and item['web_viewpoint'].count('。') == 1 for item in items)
skills = sorted(Path('.github/skills').glob('*/SKILL.md'))
assert len(skills) == 6
for path in skills:
    current = path.read_text(encoding='utf-8')
    original = subprocess.check_output(['git', 'show', f'origin/main:{path.as_posix()}'], text=True)
    assert current.startswith(original)
    assert all(f'## {heading}\n' in current for heading in ('Input', 'Output', 'Completion criteria', 'References'))
workflow = yaml.load(Path('.github/workflows/docs-check.yml').read_text(encoding='utf-8'), Loader=yaml.BaseLoader)
step = workflow['jobs']['markdown-links']['steps'][1]
assert 'pull_request' in workflow['on'] and step['uses'] == 'lycheeverse/lychee-action@v2'
assert '**/*.md' in step['with']['args'] and '--offline' not in step['with']['args']
link_re = re.compile(r'\[[^]]*\]\(([^)]+)\)')
markdown_files = [*Path('.').glob('*.md'), *Path('.github').rglob('*.md'), *Path('docs').rglob('*.md'), *Path('templates').rglob('*.md')]
for markdown in markdown_files:
    for target in link_re.findall(markdown.read_text(encoding='utf-8')):
        target = target.strip().split()[0].strip('<>')
        if target.startswith(('http://', 'https://', 'mailto:', '#')):
            continue
        assert (markdown.parent / target.split('#', 1)[0]).resolve().exists(), f'{markdown}: {target}'
print(f'PASS: required files, QV 9/40 and field constraints, 6 skills preserved + sections, workflow YAML, {len(markdown_files)} Markdown files local links')
PY
git diff --check
```

## 失敗・逸脱・未検証事項

- 失敗: なし。
- 簡易ローカルリンク検査は相対パスの存在のみを確認する。Markdown 全体のリンクと外部 URL は PR の lychee 実行で確認済み。
- アプリケーションテストはアプリ挙動を変更しないため未実施。
