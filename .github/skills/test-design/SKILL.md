---
name: test-design
description: Design traceable tests from approved specifications and applicable quality viewpoints before implementation.
---

# Test design

1. Read the approved change analysis, requirements, specifications, and applicable quality-viewpoint definitions.
2. Derive test conditions and expected results from those sources, not from the current implementation.
3. Cover relevant normal, boundary, invalid-input, authorization, failure/recovery, and regression cases. Explain any category that does not apply.
4. Choose the lowest effective test layer (unit, integration, API, E2E, or non-functional) and identify setup, isolation, cleanup, and evidence.
5. Record requirement IDs, quality-viewpoint IDs, test-design IDs (`TD-*`), and test-case IDs (`TC-*`) using [`templates/test-design.md`](../../../templates/test-design.md) and [`templates/test-cases.md`](../../../templates/test-cases.md).

Flag gaps or ambiguous expected results rather than guessing. Do not edit expected results to fit an implementation.

## Input

- Approved change analysis, requirements, and affected v1.0 specifications.
- Applicable quality viewpoints from `docs/quality-model/quality-viewpoints.yaml`.
- Test-design and test-case templates in `templates/`.

## Output

- Change-specific test design at `docs/test-design/<change-id>-test-design.md`.
- Test cases in the design document or at the location agreed by the change analysis, using `TD-*` and `TC-*` identifiers.

## Completion criteria

- [ ] Every test condition traces to an applicable requirement and quality viewpoint, or records why an identifier is unavailable.
- [ ] Expected results are derived from approved specifications.
- [ ] Applicable normal, boundary, invalid-input, authorization, failure/recovery, and regression conditions are considered.
- [ ] Test layer, isolation, cleanup, evidence, coverage gaps, and open questions are documented.
- [ ] Test design is recorded before implementation begins.

## References

- Templates: [`templates/test-design.md`](../../../templates/test-design.md), [`templates/test-cases.md`](../../../templates/test-cases.md)
- Test design: [`docs/test-design/`](../../../docs/test-design/)
- Requirements and specifications: [`docs/requirements/`](../../../docs/requirements/), [`docs/specifications/`](../../../docs/specifications/), [`docs/architecture/`](../../../docs/architecture/)
- Quality viewpoints: [`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
