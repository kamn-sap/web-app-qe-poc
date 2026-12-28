# Test design

- Design ID: `TD-005`
- Change request: `CR-001`
- Status: Draft
- Baseline: `v1.0.0`
- Related requirements: `REQ-003`, `REQ-004`, `REQ-010`
- Related functions: `FUNC-003`, `FUNC-004`, `FUNC-005`, `FUNC-007`, `FUNC-008`, `FUNC-011`
- Quality viewpoints: `QV-001`, `QV-002`, `QV-012`, `QV-021`, `QV-022`, `QV-029`, `QV-031`
- Change analysis: [CR-001](../requirements/change-analysis-cr-001.md)
- Specifications: [requirements](../requirements/requirements-v1.0.md), [functional specifications](../specifications/functional-specifications-v1.0.md), [API](../architecture/api-specification-v1.0.yaml), [database design](../architecture/database-design-v1.0.md)

## Scope and strategy

- Quality viewpoint rationale:
  - `QV-001`: E2E verifies all requested priority workflows are available from the UI.
  - `QV-002`: API and E2E assert returned, persisted, and filtered values against the approved enum/default contract.
  - `QV-012`: UI selection prevents free-form priority entry; API invalid-value cases verify rejected input does not mutate tasks.
  - `QV-021`: unauthenticated and cross-owner list behavior is checked for the new query parameter.
  - `QV-022`: valid persistence, rejected updates, and legacy-item compatibility protect task data integrity.
  - `QV-029`: change analysis, specification, design, test IDs, and execution record remain cross-linked for review.
  - `QV-031`: legacy fixtures and bounded E2E assertions make the behavior reproducible and observable.

- In scope: default and explicit priority on create, editing and validation, visible priority, single-value priority filtering, legacy-item compatibility, owner authorization, and AND composition with existing text search.
- Out of scope: multi-select filtering, priority-based ordering, performance thresholds, and changing or aliasing the existing `search` query parameter.
- Test layers:
  - Backend Vitest/API tests for input validation, response and persistence behavior, filtering, legacy records, and authorization.
  - Playwright E2E for task create/edit/display and priority filtering.
  - Existing E2E `TC-018`–`TC-026` and backend tests remain the regression suite.
- Environment and test-data isolation: use existing Docker Compose DynamoDB Local / AWS Emulator test environment, authenticated test agent, unique task IDs, and direct insertion of a legacy-shaped item without the new attribute. Remove each created item in `finally` cleanup.
- Evidence to collect: exact Vitest/Playwright results, typecheck/build results, test artifacts, CI run URL, and tested commit SHA in `TR-005`.

## Test conditions

| Condition | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Risk / rationale |
| --- | --- | --- | --- |
| Create with no priority and with each supported value; verify returned and persisted state | `REQ-010` | `QV-001`, `QV-002`, `QV-022` | Ensures the default and explicit values are consistent across API and storage. |
| Update priority to each supported value and reject invalid create/update values without changing saved priority | `REQ-004`, `REQ-010` | `QV-002`, `QV-022` | Prevents invalid state and verifies create/edit use the same enum. |
| Read/list/filter a legacy task with no stored priority as `medium` | `REQ-010` | `QV-002`, `QV-022`, `QV-031` | Protects existing DynamoDB data without requiring a bulk migration. |
| Filter by each individual priority, omit it, and combine it with text search | `REQ-003`, `REQ-010` | `QV-001`, `QV-002` | Verifies exact matches, AND composition, and unchanged unfiltered list behavior. |
| Apply priority filtering while unauthenticated or under another owner | `REQ-002`, `REQ-010` | `QV-021`, `QV-022` | Ensures the new query parameter cannot bypass authentication or partition ownership. |
| Select, edit, display, and filter priorities through the browser | `REQ-010` | `QV-001`, `QV-002`, `QV-012` | Validates user-visible priority workflow. |
| Run established authentication, CRUD, search, validation, owner, attachment, and event tests | `REQ-001`–`REQ-009` | `QV-001`, `QV-002`, `QV-021`, `QV-022`, `QV-031` | Guards existing behavior; explicit E2E regression remains `TC-018`–`TC-026`. |

## Test cases

| Test ID | Design (`TD-*`) | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-027` | `TD-005` | `REQ-010` | `QV-001`, `QV-002`, `QV-022` | API/Vitest | High |
| `TC-028` | `TD-005` | `REQ-004`, `REQ-010` | `QV-002`, `QV-022` | API/Vitest | High |
| `TC-029` | `TD-005` | `REQ-010` | `QV-002`, `QV-022`, `QV-031` | API/Vitest | High |
| `TC-030` | `TD-005` | `REQ-003`, `REQ-010` | `QV-001`, `QV-002` | API/Vitest | High |
| `TC-031` | `TD-005` | `REQ-002`, `REQ-010` | `QV-021`, `QV-022` | API/Vitest | High |
| `TC-032` | `TD-005` | `REQ-010` | `QV-001`, `QV-002`, `QV-012` | E2E/Playwright | High |

### `TC-027` — Create default and explicit priority

- Preconditions and data: Authenticated API agent; unique task title.
- Steps:
  1. Create a task without a `priority` field.
  2. Create tasks with `high`, `medium`, and `low`.
  3. Read each created task and inspect its stored DynamoDB item.
- Expected result (derived from CR-001 acceptance criteria): The omitted priority is returned and stored as `medium`; every valid explicit value is returned and persisted unchanged.
- Cleanup: Delete created DynamoDB items.
- Evidence: API responses and saved item values.

### `TC-028` — Update priority and reject invalid values

- Preconditions and data: Authenticated API agent; an owned task created with a known priority.
- Steps:
  1. PATCH the task with each supported value and read it back.
  2. Attempt create and PATCH requests with an unsupported string, a number, and `null`.
  3. Read the task after each rejected PATCH.
- Expected result (derived from CR-001 acceptance criteria): Supported values persist. Invalid values return `400`; rejected values are not stored and the last valid priority remains unchanged.
- Cleanup: Delete created task items.
- Evidence: HTTP statuses, error body, and final task state.

### `TC-029` — Legacy item defaults to medium

- Preconditions and data: Authenticated API agent; a valid DynamoDB task item deliberately written without a `priority` attribute.
- Steps:
  1. Read the task directly and through the task list.
  2. Request the task list filtered to `medium`, then to `high`.
  3. PATCH a non-priority field and read the task again.
- Expected result (derived from CR-001 acceptance criteria and the documented no-bulk-migration policy): Reads and list responses expose the legacy task as `medium`; the `medium` filter includes it and `high` excludes it. A non-priority edit succeeds and the task remains effectively `medium`; a missing attribute does not make the item unreadable.
- Cleanup: Delete the legacy-shaped item.
- Evidence: API responses and DynamoDB item before/after, showing no global backfill was needed.

### `TC-030` — Priority list filtering

- Preconditions and data: Authenticated API agent; one task per supported priority and one legacy task without a priority attribute.
- Steps:
  1. Request `/api/tasks?priority=high`, `medium`, and `low`.
  2. Request `/api/tasks` without a priority parameter.
  3. Request `/api/tasks?search=<unique title fragment>&priority=<matching priority>` and repeat with a non-matching priority.
- Expected result (derived from CR-001 acceptance criteria): Each filtered result contains only owned tasks with the matching effective priority; the medium result includes the legacy task. Omitting the filter returns tasks of all priorities. When both filters are supplied, only tasks satisfying both are returned. No ordering assertion is made.
- Cleanup: Delete all created items.
- Evidence: Returned task IDs and effective priorities.

### `TC-031` — Priority filter authentication and ownership

- Preconditions and data: One task owned by the authenticated test principal and one task under a distinct owner partition.
- Steps:
  1. Request a filtered list without authentication.
  2. Request each priority-filtered list as the authenticated owner.
  3. Attempt to access the other owner's task through the existing task API.
- Expected result (derived from the existing owner-scoping contract and CR-001): Unauthenticated requests return `401`; filtered results include only matching tasks in the authenticated user's partition; the other owner's task is not returned or made accessible.
- Cleanup: Delete both test items directly.
- Evidence: HTTP status and returned task IDs.

### `TC-032` — Browser priority workflow

- Preconditions and data: Authenticated browser session; unique run marker; task list page.
- Steps:
  1. Create a task using the default priority and another using each explicit priority.
  2. Verify each task displays its selected/effective priority.
  3. Edit one task to a different priority and verify its displayed value changes.
  4. Enter a text search and select a priority; change the priority without clearing the text search.
  5. Filter by each priority and clear the priority filter.
- Expected result (derived from CR-001 acceptance criteria): Create defaults to `medium`; selection and edit persist; list displays the effective priority; each one-value filter shows only the selected priority; text search and priority filtering remain independently selectable and show their intersection; clearing the priority filter restores the text-search-only results.
- Cleanup: Delete test tasks via the authenticated API.
- Evidence: Playwright assertions and failure artifacts.

## Coverage and gaps

- Covered concerns: normal values, default, invalid enum values and types, persistence, legacy missing-field behavior, single-priority filtering, authentication/authorization, UI workflow, and regression.
- Existing regression cases: run all backend Vitest tests and E2E `TC-018`–`TC-026`; in particular `TC-021` CRUD, `TC-022` search, `TC-023` input boundaries, `TC-024` owner authorization, and `TC-026` event status.
- Uncovered concerns and rationale: Multi-select semantics and priority-based ordering are explicitly out of scope per requester decisions recorded in [CR-001](../requirements/change-analysis-cr-001.md).
- Failure/recovery: A DynamoDB dependency outage is not priority-specific; existing dependency tests remain in regression. No new recovery guarantee is specified.
