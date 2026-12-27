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
