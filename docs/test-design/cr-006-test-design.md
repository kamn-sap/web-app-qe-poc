# Test design

- Design ID: `TD-010`
- Change request / Issue: `CR-006` / [#11](https://github.com/kamn-sap/web-app-qe-poc/issues/11)
- Status: Draft — recorded before the documentation changes; human review pending
- Related requirements (`REQ-*`): N/A — repository process and documentation only
- Related functions (`FUNC-*`): N/A — no application behavior change
- Quality viewpoints (`QV-*`): `QV-029`, `QV-030`, `QV-031`; evaluated scope: `QV-003`, `QV-009`, `QV-010`, `QV-013`, `QV-015`, `QV-016`, `QV-026`, `QV-027`, `QV-028`, `QV-030`, `QV-032`
- Change analysis: [CR-006](../requirements/change-analysis-cr-006.md)
- Source design: [TD-009](./cr-005-test-design.md)

## Scope and strategy

- In scope: historical Issue traceability for CR-001–003; issue-first instructions; review/static QV evidence; operations coverage/revision history; artifact indexes; documentation CI.
- Out of scope: application behavior, new QV pass criteria, user research, threat modeling, performance targets, and changing the QV master verification method.
- Test layers:
  - GitHub record inspection for Issue states and links.
  - Static documentation inspection for required policy text, QV row coverage, result/evidence fields, report consistency, and index links.
  - Local Markdown link/format checks; PR CI is reported separately in the pull request.
- Environment and isolation: read-only inspection of historical PRs and existing source documents; no application data or shared services are changed.
- Evidence to collect: GitHub Issue URLs/states, QV-by-QV file references, exact local check commands/results, and PR CI status.

## Test conditions and cases

| Test ID | Condition | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-055` | CR-001–003 issues link their CR analysis, TD, corresponding PR, and have the requested closed state | N/A (process record) | `QV-029` | GitHub record review | High |
| `TC-056` | All three process documents require Issue-first/CR-ID association; the PR Issue field remains present | N/A (process record) | `QV-029`, `QV-030` | Static documentation review | High |
| `TC-057` | Exactly the 11 TD-009 review/static QVs have procedures, explicit results, evidence, and honest human-review flags | N/A (quality evidence) | `QV-029`, `QV-031` and the 11 evaluated QVs | Static evidence review | High |
| `TC-058` | Operations coverage and revision history reflect the checklist; TD/TR indexes and their local links are consistent | N/A (record keeping) | `QV-029`, `QV-031` | Static documentation/link checks | High |

### `TC-055` — Historical Issue traceability

- Preconditions and data: CR-001–003 analysis, TD, TR, and merged PR links are available.
- Steps:
  1. Open each backfilled Issue.
  2. Confirm its CR-ID, change analysis, corresponding TD, and PR links.
  3. Confirm each historical Issue is closed.
- Expected result (derived from CR-006 acceptance criteria): all three records link the matching artifacts and are closed.
- Cleanup: none.
- Evidence: Issue URLs and states.

### `TC-056` — Issue-first policy presence

- Preconditions and data: `AGENTS.md`, `.github/copilot-instructions.md`, requirements-analysis skill, and PR template.
- Steps:
  1. Check that each required workflow document prohibits implementation before Issue creation.
  2. Check that the CR-ID is associated with the Issue.
  3. Check that the existing PR Issue field is not removed.
- Expected result (CR-006-AC-002): all process locations state the required gate and the existing PR field remains available.
- Cleanup: none.
- Evidence: changed file sections and local Markdown/link check.

### `TC-057` — Eleven-QV evidence completeness

- Preconditions and data: TD-009's review/static classification and the QV master.
- Steps:
  1. Compare the distinct review/static QV IDs to the checklist.
  2. For every row, inspect the procedure, explicit result, evidence, and human-review flag where a pass is not supported.
  3. Confirm no uncertain outcome is labeled pass and note the QV-032 method discrepancy.
- Expected result (CR-006-AC-003): all 11 IDs are present once, each has the required fields, unresolved judgments are explicitly pending human review, and no unsupported pass is claimed.
- Cleanup: none.
- Evidence: checklist rows and source files.

### `TC-058` — Evaluation and index consistency

- Preconditions and data: operations evaluation, test-design and operations README indexes, changed Markdown files.
- Steps:
  1. Compare evaluation coverage text/table and revision history with the checklist result.
  2. Check TD/TR entries and their relative links.
-  3. Run local Markdown link and whitespace checks; report PR CI separately in the PR.
- Expected result (CR-006-AC-004): counts/statuses agree, index links resolve, and local checks report their actual outcomes.
- Cleanup: none.
- Evidence: exact local check output; PR CI status is recorded in the PR report.

## Coverage and gaps

- Covered concerns: issue/CR traceability, policy text, checklist completeness, coverage consistency, local documentation checks, and CI reporting.
- Uncovered concerns: whether humans approve user-facing usability, security threat scope, modularity/reuse criteria, or the QV-032 browser/OS matrix. These are review decisions, not static-test pass criteria.
- Open question: QV-032 master method is `E2E`, but TD-009 classifies the requested assessment as review/static. Record the mismatch and ask the human reviewer; do not silently change either artifact.
