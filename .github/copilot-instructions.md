# Copilot instructions

## Purpose and source of truth

- This repository is a quality-engineering PoC. Follow the phases and goals in [`plan.md`](../plan.md).
- Approved requirements and specifications are the source of truth for application behavior. Do not invent behavior, stack choices, acceptance criteria, or AWS emulator decisions when they are not documented.
- When requirements are ambiguous, list the open questions and affected decisions in the relevant change analysis or PR. Do not silently resolve them.

## Change workflow

For a change request:

1. Identify the affected requirement, function, API, data, and architecture documents; record gaps and assumptions.
2. Design tests before implementation. Link each test design and test case to requirement IDs and applicable quality-viewpoint IDs.
3. Implement the smallest change that meets the approved acceptance criteria. Update specifications when behavior changes.
4. Run the relevant checks and report exact commands and outcomes. Preserve failure output and evidence; do not report unrun checks as passing.
5. Summarize scope, traceability, risks, test results, and remaining questions in the PR.

Never delete or skip a failing test merely to make a check pass, and never change expected results to match an implementation without an approved specification change. Do not merge changes or bypass human review.

## Quality and traceability

- Use the templates in [`templates/`](../templates/) for project artifacts.
- Preserve the IDs `REQ-*`, `FUNC-*`, `QV-*`, `TD-*`, `TC-*`, and `TR-*` and link related artifacts.
- Select the test layer that can verify the claim (unit, integration, API, E2E, or non-functional); do not force every quality concern into E2E.
- For asynchronous behavior, verify state with bounded polling rather than fixed sleeps.
- Keep test data and environments isolated. Capture relevant logs and evidence for failures.
- Report coverage gaps and unverified quality concerns explicitly.

## Implementation discipline

- Follow existing project conventions and keep changes within the approved request.
- Do not add dependencies, infrastructure, or technology choices without a documented need.
- Do not expose credentials or place secrets in source, fixtures, logs, or reports.
- Update directly related documentation when behavior or workflows change.
