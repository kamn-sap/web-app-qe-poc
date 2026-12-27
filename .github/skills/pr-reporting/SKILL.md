---
name: pr-reporting
description: Prepare a reviewable PR summary with requirement traceability, test evidence, risks, and open questions.
---

# PR reporting

1. Summarize the change and link the originating Issue and affected specification/requirement IDs.
2. Describe the test design and list exact checks with pass/fail/not-run outcomes.
3. Link execution results and available CI artifacts such as logs, screenshots, traces, or reports.
4. Call out behavior/specification changes, coverage gaps, risks, and unresolved questions.
5. Complete the repository [PR template](../../PULL_REQUEST_TEMPLATE.md). Keep human review and approval explicit; do not merge.

## Input

- Approved change request, analysis, affected specifications, and traceability IDs.
- Test design, test cases, execution records, and CI evidence.
- AI identity and the work generated or changed by each AI involved.

## Output

- Completed pull request description using `.github/PULL_REQUEST_TEMPLATE.md`.
- When a durable report is required, save it under `docs/operations/` using `templates/pr-report.md`.

## Completion criteria

- [ ] The PR describes scope and links the originating request and related requirement, function, quality, design, case, and result IDs.
- [ ] Exact checks and outcomes, risks, coverage gaps, and unverified cases are reported.
- [ ] Unresolved decisions and their impact are stated rather than guessed.
- [ ] The PR records which AI generated or changed which work.
- [ ] Human review and approval are required; no merge is performed by AI.

## References

- Templates: [`templates/pr-report.md`](../../../templates/pr-report.md), [`templates/test-results.md`](../../../templates/test-results.md)
- PR template: [`.github/PULL_REQUEST_TEMPLATE.md`](../../PULL_REQUEST_TEMPLATE.md)
- Requirements, specifications, and reports: [`docs/requirements/`](../../../docs/requirements/), [`docs/specifications/`](../../../docs/specifications/), [`docs/operations/`](../../../docs/operations/)
- Test design and viewpoints: [`docs/test-design/`](../../../docs/test-design/), [`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
