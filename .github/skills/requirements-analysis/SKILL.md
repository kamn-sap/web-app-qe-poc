---
name: requirements-analysis
description: Analyze a change request against approved requirements and specifications, identify impact and unresolved questions, and produce traceable change analysis.
---

# Requirements analysis

1. Read the change request and acceptance criteria.
2. Locate the related requirement, functional, API, data, architecture, and AWS integration specifications. Treat approved documents as the source of truth.
3. Record affected and unchanged requirement/function IDs, expected behavior changes, dependencies, and likely regression areas.
4. Identify contradictions, missing acceptance criteria, and any decision that would otherwise require an assumption. State the question and its impact; do not invent a specification.
5. Produce a concise change analysis using [`templates/change-request.md`](../../../templates/change-request.md), including traceability and proposed verification areas.

Do not begin implementation when unresolved questions prevent a testable acceptance criterion.

## Input

- Change request or GitHub Issue.
- Approved requirements in `docs/requirements/` and approved v1.0 specifications in `docs/specifications/` and `docs/architecture/`.
- Applicable quality viewpoints in `docs/quality-model/quality-viewpoints.yaml`.

## Output

- Change analysis at `docs/requirements/change-analysis-<change-id>.md`, based on `templates/change-request.md`.
- Record affected requirements, functions, specifications, gaps, and open questions with their IDs; do not assign undocumented application requirements.

## Completion criteria

- [ ] The affected and unchanged requirements, functions, interfaces, and data are identified.
- [ ] Gaps, assumptions, and unresolved decisions are recorded with their impact.
- [ ] Verification areas and traceability are included.
- [ ] No behavior is inferred where approved specifications are silent.

## References

- Templates: [`templates/change-request.md`](../../../templates/change-request.md)
- Requirements and specifications: [`docs/requirements/`](../../../docs/requirements/), [`docs/specifications/`](../../../docs/specifications/), [`docs/architecture/`](../../../docs/architecture/)
- Quality viewpoints: [`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
