---
name: failure-analysis
description: Triage a test or CI failure using reproducible evidence and identify its cause without masking it.
---

# Failure analysis

1. Start from the failing `TR-*`, `TC-*`, exact command, and preserved output.
2. Determine whether the failure is caused by product behavior, test design/data, environment, or infrastructure; distinguish evidence from hypotheses.
3. Reproduce with the narrowest relevant check when safe, preserving the original failure evidence.
4. Recommend a correction tied to approved requirements. If expected behavior is unclear, record the question instead of changing the test expectation.
5. Document cause, correction, rerun result, and remaining risks using [`templates/test-results.md`](../../../templates/test-results.md).

Never delete or skip a failure, suppress diagnostic output, or report a root cause without supporting evidence.
