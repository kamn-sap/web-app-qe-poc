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
