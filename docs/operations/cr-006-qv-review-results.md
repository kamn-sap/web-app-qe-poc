# Test execution results

- Result ID: `TR-010`
- Execution date: 2026-12-29
- Change request / Issue: `CR-006` / [#11](https://github.com/kamn-sap/web-app-qe-poc/issues/11)
- Test design: [TD-010](../test-design/cr-006-test-design.md); QV review scope from [TD-009](../test-design/cr-005-test-design.md)
- Checklist: [11-QV review/static checklist](../quality-model/review-static-qv-checklist-cr-005.md)
- Environment: Linux repository checkout; GitHub CLI authenticated to `kamn-sap/web-app-qe-poc`; no application services or data changed.
- Commit: Documentation changes on `docs/cr006-issue-qv-checklist`; PR CI is reported separately in the pull request.

| Test ID (`TC-*`) | Status (pass / fail / not run) | Actual result | Evidence link |
|---|---|---|---|
| `TC-055` | pass | Retrospective Issues #12, #13, and #14 are closed. Each body includes its CR-ID, change analysis, matching TD/TR, and corresponding merged PR (#7, #5, and #6 respectively). | GitHub Issue inspection; references in the change analyses. |
| `TC-056` | pass | AGENTS, Copilot change workflow, and requirements-analysis skill require an Issue and CR-ID before implementation/analysis. The Issue form requires a CR-ID; the existing PR template Issue row remains. | Process instructions and templates. |
| `TC-057` | pass | All 11 expected QV IDs occur once. Each row has a procedure, a human-review-pending result, and evidence. No QV is claimed as passed; QV-032's method discrepancy is recorded. | [Checklist](../quality-model/review-static-qv-checklist-cr-005.md); [TD-009](../test-design/cr-005-test-design.md); QV master. |
| `TC-058` | pass | The report identifies 14 covered, 3 partially covered, 11 review-pending, and 12 out-of-scope QVs. TD-010/TR-010 and the checklist are indexed. Local whitespace, coverage, and changed-document link checks passed. | Exact checks below. |

## Checks

| Check | Exit status | Outcome | Evidence |
|---|---:|---|---|
| Historical Issue body/state inspection | 0 for each | pass | Issues #12–14 are closed and link the corresponding change analysis, TD/TR, and PR. |
| TD-009 / checklist scope and QV result audit | 0 | pass | Exactly the 11 review/static QVs are present once; all are marked for human review. |
| Operations coverage and changed-document link audit | 0 | pass | 40 QVs: 14 covered, 3 partial, 11 review-pending, 12 out of scope; audited relative links resolve. |
| `git diff --check` and `git diff --cached --check` | 0 | pass | No whitespace errors. |
| PR CI | Reported separately in the PR | Not duplicated here | The PR's latest-head workflow results are authoritative. |

## Exact commands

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

## Failures, deviations, and unverified areas

- The 11 QV rows record completed repository inspection, not QV conformance. Every conformance result remains pending human review and is excluded from coverage.
- The first operations tally assertion failed because the broad `| QV-` selector also counted a residual-risk row, producing 41 rows. The exact attempted command was `python3 -c 'from pathlib import Path; rows=[line.split("|")[4].strip() for line in Path("docs/operations/operations-evaluation-v1.md").read_text().splitlines() if "| QV-" in line]; counts={"covered":sum("✅ カバー" in row for row in rows),"partial":sum("🟡 部分カバー" in row for row in rows),"review":sum("🔍 要人間レビュー" in row for row in rows),"out_of_scope":sum(row=="未カバー" for row in rows)}; assert len(rows)==40 and counts=={"covered":14,"partial":3,"review":11,"out_of_scope":12}, (len(rows),counts); print(counts)'`. Output: `AssertionError: (41, {'covered': 14, 'partial': 3, 'review': 11, 'out_of_scope': 12})`. The selector was narrowed to table rows; the corrected check passed with 40 rows and the same category totals.
- `QV-032` has conflicting verification-method descriptions: the QV master says E2E while TD-009 classifies the check as review/static. The discrepancy is preserved for human decision.
- User studies, approved usability criteria, an approved threat model, module/reuse/modifiability criteria, and a browser/OS matrix remain unverified. No application behavior or QV master definition was changed.
- PR CI state is reported separately in the PR; this record does not infer a CI result.
