---
name: implementation
description: Implement an approved change and its tests while preserving specifications and traceability.
---

# Implementation

1. Confirm that the change has testable acceptance criteria and that test design has been recorded.
2. Follow existing repository conventions and implement only the approved scope.
3. Add or update tests for the designed cases and keep their `TD-*`, `TC-*`, `REQ-*`, and `QV-*` links discoverable.
4. Update specifications and traceability when behavior or interfaces change.
5. Run relevant checks, inspect the diff, and report any failures or unverified cases.

Do not introduce undocumented behavior, dependencies, or infrastructure. Do not remove, weaken, or skip a test to conceal a defect.

## Input

- Approved change analysis and specifications for the affected behavior.
- Recorded test design and cases in `docs/test-design/`.
- Applicable quality viewpoints from `docs/quality-model/quality-viewpoints.yaml`.

## Output

- Minimal implementation and focused tests in the application and test paths identified by the approved change.
- Updated affected specifications in `docs/specifications/` or `docs/architecture/` when behavior or interfaces change.
- Updated traceability and execution evidence at the locations required by the change.

## Completion criteria

- [ ] Test design exists before implementation and is traceable to applicable IDs.
- [ ] Only the approved scope is implemented and related specifications are updated.
- [ ] No failing test is deleted, skipped, weakened, or given an unapproved expected result.
- [ ] Relevant checks are run and exact outcomes are reported.
- [ ] The diff contains no unrelated changes and is ready for human review.

## References

- Templates: [`templates/test-design.md`](../../../templates/test-design.md), [`templates/test-cases.md`](../../../templates/test-cases.md), [`templates/test-results.md`](../../../templates/test-results.md)
- Requirements and specifications: [`docs/requirements/`](../../../docs/requirements/), [`docs/specifications/`](../../../docs/specifications/), [`docs/architecture/`](../../../docs/architecture/)
- Test design and quality viewpoints: [`docs/test-design/`](../../../docs/test-design/), [`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
