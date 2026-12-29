# Change request analysis

- Change ID: `CR-006`
- Issue: [#11](https://github.com/kamn-sap/web-app-qe-poc/issues/11)
- Request: Establish issue-first change governance and record TD-009 review/static QV results
- Requester: User
- Date: 2026-12-29
- Status: Draft — human review pending
- Test design: [TD-010](../test-design/cr-006-test-design.md)

## Background and problem

CR-001 through CR-003 have change-analysis and test-design records, but no GitHub Issues. In addition, TD-009 classifies 11 quality viewpoints for review/static confirmation; their checklist evidence needs a focused record under `docs/quality-model/` and matching coverage in the operations evaluation.

## Requested change

- Backfill Issues for CR-001 through CR-003, cross-link each to its change analysis, test design, and completed PR, and close those historical Issues.
- Require a created GitHub Issue and an explicit CR-ID association before any future change implementation begins.
- Record a procedure, observed result, evidence, and any human-review need for each of the 11 TD-009 review/static QVs.
- Update the operations coverage record and relevant artifact indexes; report these work areas separately in the PR.

## Acceptance criteria

| ID | Given / condition | When / action | Then / observable outcome |
| --- | --- | --- | --- |
| CR-006-AC-001 | CR-001 through CR-003 have existing change analyses, TDs, and completed PRs | Their retrospective Issues are created | Each Issue identifies its CR-ID and links the analysis, TD, and corresponding PR; the historical Issue is closed. |
| CR-006-AC-002 | A future change request is submitted | The repository workflow is followed | AGENTS, Copilot change workflow, and requirements-analysis skill require an Issue and CR-ID association before implementation; the existing PR Issue field remains usable. |
| CR-006-AC-003 | TD-009 review/static QVs are assessed | Evidence is recorded | All 11 QVs have a procedure, explicit result, and source evidence; uncertain or failing judgments are not reported as passing and are marked for human review. |
| CR-006-AC-004 | The QV checklist and review results are recorded | Operations and artifact indexes are updated | Coverage states, revision history, TD/TR traceability, and index links agree. |
| CR-006-AC-005 | The documentation changes are proposed | Repository checks and PR reporting run | Exact check outcomes and CI status are reported; no merge is performed and human review remains required. |

## Traceability and impact

- Related requirements (`REQ-*`): None. This change governs process/documentation and does not change application behavior.
- Related functions (`FUNC-*`): None.
- Related quality viewpoints (`QV-*`): `QV-029`, `QV-030`, `QV-031`; checklist scope `QV-003`, `QV-009`, `QV-010`, `QV-013`, `QV-015`, `QV-016`, `QV-026`, `QV-027`, `QV-028`, `QV-030`, `QV-032`.
- Affected documents: [AGENTS.md](../../AGENTS.md), [Copilot instructions](../../.github/copilot-instructions.md), [requirements-analysis skill](../../.github/skills/requirements-analysis/SKILL.md), CR-001–003 analyses, [TD-009](../test-design/cr-005-test-design.md), [operations evaluation](../operations/operations-evaluation-v1.md), and test-design/operations indexes.
- Application, API, data, architecture, infrastructure, and AWS behavior: unchanged.
- Regression / verification areas: GitHub Issue status and references; process-rule wording; completeness and local links of the 11-QV evidence record; operations coverage and revision history; documentation CI.

## Open questions and constraints

| Question / constraint | Impact if unresolved | Decision / owner |
| --- | --- | --- |
| `QV-032` in the quality viewpoint master specifies `E2E`, while TD-009 classifies this check as review/static because no browser/OS matrix is approved. | A static configuration review cannot establish cross-environment adaptability. This record can document the configured environment and missing matrix, but cannot claim full QV-032 coverage. | ❓ Human reviewer to decide whether to retain the TD-009 classification or revise the verification approach; no QV master change is assumed. |
| Several QVs require representative-user, threat-model, or objective acceptance criteria that are not in the approved records. | Their pass criteria cannot be verified from repository inspection alone. | 🔍 Mark the result as pending and request human review; do not infer a pass. |

## Verification approach

- Execute [TD-010](../test-design/cr-006-test-design.md) before considering the documentation changes complete.
- Verify the three historical Issue records and their state on GitHub, then check local cross-links and the issue-first text.
- Compare the 11 distinct QV IDs in the checklist against the TD-009 classification; verify every result and evidence reference.
- Confirm operations coverage, revision history, and both artifact indexes; run repository documentation checks and inspect PR CI.
- Do not change application behavior or treat this process review as approval of unresolved QV criteria.
