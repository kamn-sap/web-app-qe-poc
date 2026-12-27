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
