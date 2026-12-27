---
name: test-execution
description: Run the checks applicable to a change and record reproducible results and failure evidence.
---

# Test execution

1. Identify the checks required by the change and the repository's documented commands.
2. Run checks in an isolated, documented environment and preserve the exact command, tool/environment versions when relevant, and exit status.
3. Record each result against its `TC-*` and create/link `TR-*` execution records using [`templates/test-results.md`](../../../templates/test-results.md).
4. For failures, retain actionable logs, screenshots, traces, or reports and identify the failed case. Do not convert a failure into a pass by skipping it.
5. State which checks were not run and why. Never claim success for an unexecuted check.

For asynchronous processing, use a bounded condition-based poll and report its timeout; do not use a fixed sleep as the success criterion.

## Input

- Recorded test design and cases in `docs/test-design/`.
- Approved requirements and specifications relevant to the checks.
- Test commands and environment instructions already documented by the project.

## Output

- Test execution records using `templates/test-results.md`, stored under `docs/operations/` and identified by `TR-*`.
- Exact commands, outcomes, environment details, and relevant failure evidence.

## Completion criteria

- [ ] Applicable checks are run without altering or suppressing failures.
- [ ] Each result is linked to its `TC-*` and a `TR-*` execution record.
- [ ] Commands, environment details, exit status, and evidence are reproducible.
- [ ] Failed and not-run checks are explicitly reported with reasons.

## References

- Templates: [`templates/test-results.md`](../../../templates/test-results.md), [`templates/test-cases.md`](../../../templates/test-cases.md)
- Execution records: [`docs/operations/`](../../../docs/operations/)
- Requirements and test design: [`docs/requirements/`](../../../docs/requirements/), [`docs/specifications/`](../../../docs/specifications/), [`docs/test-design/`](../../../docs/test-design/)
