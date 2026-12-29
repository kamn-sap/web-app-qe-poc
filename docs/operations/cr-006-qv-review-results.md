# テスト実行結果

- 実行 ID: `TR-010`
- 実行日: 2026-12-29
- 変更要求 / Issue: `CR-006` / [#11](https://github.com/kamn-sap/web-app-qe-poc/issues/11)
- テスト設計: [TD-010](../test-design/cr-006-test-design.md)。QV レビュー範囲は [TD-009](../test-design/cr-005-test-design.md) に基づく
- checklist: [11-QV レビュー/静的 checklist](../quality-model/review-static-qv-checklist-cr-005.md)
- 環境: Linux repository checkout、GitHub CLI は `kamn-sap/web-app-qe-poc` に認証済み。アプリケーションサービスやデータは変更していない。
- commit: `docs/cr006-issue-qv-checklist` 上の文書変更。PR CI は pull request で別途報告する。

| テスト ID (`TC-*`) | 状態 (成功 / 失敗 / 未実行) | 実際の結果 | 証跡 |
|---|---|---|---|
| `TC-055` | 成功 | 遡及して起票した Issue #12、#13、#14 はクローズ済み。各本文に CR-ID、変更分析、対応する TD/TR、対応する merge 済み PR (#7、#5、#6) が記録されている。 | GitHub Issue の確認、変更分析内の参照 |
| `TC-056` | 成功 | AGENTS、Copilot の変更手順、requirements-analysis skill は、実装/分析前に Issue と CR-ID を必須としている。Issue form は CR-ID を要求し、既存 PR template の Issue 行も残っている。 | 作業手順書と template |
| `TC-057` | 成功 | 期待される QV ID 11 件が各 1 回記載されている。各行に手順、人間レビュー待ちの結果、証跡がある。合格と主張する QV はなく、QV-032 の方法の不一致も記録されている。 | [Checklist](../quality-model/review-static-qv-checklist-cr-005.md)、[TD-009](../test-design/cr-005-test-design.md)、QV master |
| `TC-058` | 成功 | レポートでは 14 QV をカバー、3 QV を部分カバー、11 QV をレビュー待ち、12 QV を対象外としている。TD-010/TR-010 と checklist は索引に掲載。ローカル whitespace、カバレッジ、変更文書のリンク検査が成功。 | 以下の正確な検査 |

## 検査

| 検査 | 終了 status | 結果 | 証跡 |
|---|---:|---|---|
| 過去の Issue 本文/状態確認 | 各 0 | 成功 | Issue #12–14 はクローズ済みで、対応する変更分析、TD/TR、PR にリンクしている。 |
| TD-009 / checklist の範囲と QV 結果の監査 | 0 | 成功 | レビュー/静的対象の QV が正確に 11 件、各 1 回記載され、すべて人間レビュー待ち。 |
| Operations のカバレッジと変更文書リンクの監査 | 0 | 成功 | QV 40 件: 14 カバー、3 部分カバー、11 レビュー待ち、12 対象外。監査した相対リンクは解決する。 |
| `git diff --check` と `git diff --cached --check` | 0 | 成功 | whitespace error なし。 |
| PR CI | PR で別途報告 | ここでは重複記載しない | PR の最新 head の workflow 結果を正式な記録とする。 |

## 正確なコマンド

```sh
gh issue view 13 --json number,title,state,url,body
gh issue view 14 --json number,title,state,url,body
gh issue view 12 --json number,title,state,url,body

python3 -c 'from pathlib import Path; import re; td=Path("docs/test-design/cr-005-test-design.md").read_text(); checklist=Path("docs/quality-model/review-static-qv-checklist-cr-005.md").read_text(); expected=re.findall(r"\| `(QV-\d{3})` \| Review / static \|", td); actual=re.findall(r"\| `(QV-\d{3})` \|", checklist); assert len(expected)==11 and set(expected)==set(actual) and len(actual)==11, (expected,actual); print(f"TD-009 review/static QVs match checklist: {expected}")'
python3 -c 'from pathlib import Path; import re; p=Path("docs/quality-model/review-static-qv-checklist-cr-005.md").read_text(); ids=re.findall(r"\| `(QV-\d{3})` \|", p); expected={"QV-003","QV-009","QV-010","QV-013","QV-015","QV-016","QV-026","QV-027","QV-028","QV-030","QV-032"}; assert len(ids)==11 and set(ids)==expected and len(set(ids))==11, (len(ids), ids); assert all("判定保留（要人間レビュー）" in line for line in p.splitlines() if re.match(r"\| `QV-\d{3}` \|", line)); print(f"11 QV rows verified; all marked human review: {ids}")'
python3 -c 'from pathlib import Path; import re; rows=[line.split("|")[4].strip() for line in Path("docs/operations/operations-evaluation-v1.md").read_text().splitlines() if re.match(r"^\| [^|]+ \| [^|]+ \| QV-\d{3} \|", line)]; counts={"covered":sum("✅ カバー" in row for row in rows),"partial":sum("🟡 部分カバー" in row for row in rows),"review":sum("🔍 要人間レビュー" in row for row in rows),"out_of_scope":sum(row=="未カバー" for row in rows)}; assert len(rows)==40 and counts=={"covered":14,"partial":3,"review":11,"out_of_scope":12}, (len(rows),counts); print(counts)'
python3 -c 'from pathlib import Path; import re; files=["AGENTS.md",".github/copilot-instructions.md",".github/skills/requirements-analysis/SKILL.md",".github/ISSUE_TEMPLATE/change-request.yml","docs/requirements/README.md","docs/requirements/change-analysis-cr-001.md","docs/requirements/change-analysis-cr-002.md","docs/requirements/change-analysis-cr-003.md","docs/requirements/change-analysis-cr-006.md","docs/test-design/README.md","docs/test-design/cr-006-test-design.md","docs/operations/README.md","docs/operations/operations-evaluation-v1.md","docs/operations/qv-uncovered-review-checklist.md","docs/operations/cr-006-qv-review-results.md","docs/quality-model/README.md","docs/quality-model/review-static-qv-checklist-cr-005.md"]; missing=[]; pattern=re.compile(r"\]\(([^)]+)\)"); [missing.append((name, link)) for name in files for link in pattern.findall(Path(name).read_text()) if not re.match(r"(?:[a-z]+:|#)", link, re.I) and not (Path(name).parent / link.split("#",1)[0].split("?",1)[0]).exists()]; assert not missing, missing; print(f"Local Markdown links resolve in {len(files)} changed files")'
git diff --check
git diff --cached --check
```

## 失敗、差異、未検証範囲

- 11 QV 行は repository の確認を完了した記録であり、QV 適合を示すものではない。適合結果はすべて人間レビュー待ちで、カバレッジには含めていない。
- 最初の operations 集計 assertion は、広すぎる `| QV-` selector が残存リスク行も数えたため、41 行となり失敗した。実行した正確なコマンドは `python3 -c 'from pathlib import Path; rows=[line.split("|")[4].strip() for line in Path("docs/operations/operations-evaluation-v1.md").read_text().splitlines() if "| QV-" in line]; counts={"covered":sum("✅ カバー" in row for row in rows),"partial":sum("🟡 部分カバー" in row for row in rows),"review":sum("🔍 要人間レビュー" in row for row in rows),"out_of_scope":sum(row=="未カバー" for row in rows)}; assert len(rows)==40 and counts=={"covered":14,"partial":3,"review":11,"out_of_scope":12}, (len(rows),counts); print(counts)'`。出力: `AssertionError: (41, {'covered': 14, 'partial': 3, 'review': 11, 'out_of_scope': 12})`。selector を表の行に絞り、修正版の検査は 40 行、同じ分類件数で成功した。
- `QV-032` の検証方法の説明は不一致。QV master は E2E とし、TD-009 はレビュー/静的と分類している。この不一致は人間の判断に委ねるため維持する。
- ユーザー調査、承認済みユーザビリティ基準、承認済み threat model、モジュール性/再利用性/変更容易性の基準、browser/OS の組み合わせは未検証。アプリケーション動作や QV master 定義は変更していない。
- PR CI の状態は PR で別途報告する。この記録では CI 結果を推測しない。
