---
name: pr-reporting
description: Prepare a reviewable PR summary with requirement traceability, test evidence, risks, and open questions.
---

# PR reporting

1. Write the PR body in Japanese. Open with 2–3 plain-language sentences that explain what changes for users and why.
2. Show the change flow with a Mermaid `flowchart` or `sequenceDiagram`.
3. Use tables to organize the change summary, verification outcomes, and traceability. Link the originating Issue and affected specification/requirement IDs.
4. Describe the test design and list exact checks with explicit `✅ 成功` / `❌ 失敗` / `⚠️ 注意` / `❓ 未決定` / `🔍 要レビュー` status. State unrun checks as unrun; never use an emoji or simplified wording to obscure a failure, missing evidence, or check that was not run.
5. Link execution results and available CI artifacts such as logs, screenshots, traces, or reports.
6. Briefly explain specialist terms on first use so a non-specialist reviewer can understand the impact.
7. Include a 「レビューのポイント」 section that explicitly lists the approval decision and every unresolved decision requiring reviewer input.
8. Call out behavior/specification changes, coverage gaps, risks, and unresolved questions.
9. Complete the repository [PR template](../../PULL_REQUEST_TEMPLATE.md). Keep human review and approval explicit; do not merge.

## Input

- Approved change request, analysis, affected specifications, and traceability IDs.
- Test design, test cases, execution records, and CI evidence.
- AI identity and the work generated or changed by each AI involved.

## Output

- Completed pull request description using `.github/PULL_REQUEST_TEMPLATE.md`.
- When a durable report is required, save it under `docs/operations/` using `templates/pr-report.md`.
- The PR description follows the Japanese, plain-language, Mermaid, table, status, glossary, and review-point rules above.

## Completion criteria

- [ ] The PR describes scope and links the originating request and related requirement, function, quality, design, case, and result IDs.
- [ ] Exact checks and outcomes, risks, coverage gaps, and unverified cases are reported.
- [ ] The body is in Japanese, begins with 2–3 plain-language sentences, and includes a Mermaid change-flow diagram.
- [ ] Change summary, verification outcomes, and traceability are organized in tables; specialist terms have short explanations.
- [ ] Status markers never make failed or unrun checks ambiguous, and 「レビューのポイント」 lists the approval decision and unresolved decisions.
- [ ] Unresolved decisions and their impact are stated rather than guessed.
- [ ] The PR records which AI generated or changed which work.
- [ ] Human review and approval are required; no merge is performed by AI.

## References

- Templates: [`templates/pr-report.md`](../../../templates/pr-report.md), [`templates/test-results.md`](../../../templates/test-results.md)
- PR template: [`.github/PULL_REQUEST_TEMPLATE.md`](../../PULL_REQUEST_TEMPLATE.md)
- Requirements, specifications, and reports: [`docs/requirements/`](../../../docs/requirements/), [`docs/specifications/`](../../../docs/specifications/), [`docs/operations/`](../../../docs/operations/)
- Test design and viewpoints: [`docs/test-design/`](../../../docs/test-design/), [`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
