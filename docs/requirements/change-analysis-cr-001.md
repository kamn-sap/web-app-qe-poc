# Change request analysis

- Change ID: `CR-001`
- GitHub Issue: [#13](https://github.com/kamn-sap/web-app-qe-poc/issues/13) (closed; retrospective traceability record)
- Request: Add task priority (`high` / `medium` / `low`) to the v1.0.0 baseline
- Requester: User
- Date: 2026-12-28
- Status: Draft
- Baseline: `v1.0.0` (`56c2a3df733477dd34cdb53754140699dd178906`)
- Requirements: [requirements-v1.0.md](./requirements-v1.0.md)
- Functional specifications: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- Database: [database-design-v1.0.md](../architecture/database-design-v1.0.md)
- Architecture: [architecture-v1.0.md](../architecture/architecture-v1.0.md)
- Test design: [TD-005](../test-design/cr-001-test-design.md)

## Background and problem

The v1.0.0 task model has no priority field. Users cannot communicate relative task importance or narrow the task list by priority. CR-001 adds a priority field while preserving access to existing DynamoDB items that do not contain it.

## Requested change

- Add `high`, `medium`, and `low` task priorities, with `medium` as the creation default.
- Allow priority selection during task creation and editing.
- Return and display priority for tasks, including legacy records with no stored priority.
- Filter the task list by priority.
- State the legacy-data migration/compatibility policy in the database design.

## Acceptance criteria

| ID | Given / condition | When / action | Then / observable outcome |
| --- | --- | --- | --- |
| CR-001-AC-001 | An authenticated user creates a task without priority | The task is submitted | The task is stored and returned with `medium` priority. |
| CR-001-AC-002 | An authenticated user creates or edits an owned task | A valid priority (`high`, `medium`, or `low`) is submitted | The selected priority is persisted and returned. |
| CR-001-AC-003 | A create or edit request contains a value outside the priority enum | The request is submitted | The API rejects it as a validation error and does not apply the invalid value. |
| CR-001-AC-004 | A task item predates this change and has no priority attribute | The task is read, listed, edited, or filtered | It is treated and presented as `medium`; no legacy task is hidden or fails to load. |
| CR-001-AC-005 | An authenticated user selects `all` or one priority (`high`, `medium`, `low`) | The list is displayed | `all` or an omitted `priority` returns all owned tasks; a priority returns only matching owned tasks. Existing list ordering is unchanged. |
| CR-001-AC-006 | A request is unauthenticated or targets another user's task | It attempts list/filter/edit access | Existing authentication and owner-scoping behavior remains enforced. |
| CR-001-AC-007 | A text search and priority filter are both selected | The task list is requested | Both conditions are applied with AND semantics; the existing `search` parameter remains unchanged. |
| CR-001-AC-008 | The priority workflow is changed | Existing task, search, validation, owner-authorization, and event workflows run | Existing behavior remains intact; no priority-based sort order is introduced by this change. |

## Traceability and impact

- Related requirements:
  - `REQ-003`: task listing/search gains priority filtering.
  - `REQ-004`: task create/edit validation gains a priority enum.
  - `REQ-010` (new): task priority lifecycle, default, display, filter, and legacy compatibility.
- Related functions:
  - `FUNC-003`: list tasks and apply the optional priority filter.
  - `FUNC-004`: create with a default or selected priority.
  - `FUNC-005`: edit priority.
  - `FUNC-007`: preserve text search while adding priority filtering.
  - `FUNC-008`: validate the priority enum.
  - `FUNC-011` (new): priority selection, persistence, display, filtering, and legacy normalization.
- Quality viewpoints: `QV-001`, `QV-002`, `QV-012`, `QV-021`, `QV-022`, `QV-029`, `QV-031`.
- Affected specifications:
  - [requirements-v1.0.md](./requirements-v1.0.md): add `REQ-010` and revision history.
  - [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md): add `FUNC-011`, contracts, and revision history.
  - [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml): task input/response/patch schema and list filter parameter.
  - [database-design-v1.0.md](../architecture/database-design-v1.0.md): priority attribute, allowed values, default, and legacy-data policy.
  - [architecture-v1.0.md](../architecture/architecture-v1.0.md): update frontend/backend responsibility and traceability.
  - [TD-005](../test-design/cr-001-test-design.md) and [TR-005](../operations/cr-001-test-results.md).
- AWS integration: no change expected. Priority is a task-domain attribute; S3 objects, SQS payloads, and worker processing semantics are unchanged.
- Regression areas: `TC-018`–`TC-026`, especially `TC-021` (create/edit/delete), `TC-022` (search), `TC-023` (validation), `TC-024` (owner authorization), and `TC-026` (event display/polling); backend task API and persistence coverage in `TC-003`/`TC-005` and `TC-008`.

## Open questions and constraints

| Question / constraint | Impact if unresolved | Decision / owner |
| --- | --- | --- |
| Should the priority filter allow selecting multiple priorities at once, or exactly one? | Changes the filter control and query contract. | Decided with requester: single selection; `all` / `high` / `medium` / `low`. Multi-select is out of scope. |
| Should priority affect the default task ordering? | Changes list ordering and potentially user expectations. | Decided with requester: preserve existing ordering; priority sorting is out of scope. |
| Should text search and priority filtering be composable? | Affects combined-filter behavior and UI state interactions. | Decided with requester: they can be used together and are combined with AND. |
| Should the existing text-search parameter be renamed to `q`? | Could break existing clients and regress `TC-022`. | Decided with requester: retain `search`; do not add `q` or an alias. |
| Legacy migration policy | A bulk table rewrite would require a maintenance operation and can alter existing records. | Decided: no bulk migration; interpret a missing attribute as `medium` on reads/responses/filtering; create stores the default, and explicit priority edits persist it. |

## Verification areas

- Backend validation/API tests: create defaults, all allowed values, invalid values, patch behavior, filtering, legacy items, and owner isolation.
- E2E: choose priority at creation/edit, verify list display, and exercise each filter value.
- Regression: run existing backend Vitest and all Playwright tests `TC-018`–`TC-026`.
- Repository checks: backend typecheck, frontend build, API schema checks, and CI on the pull request.
- Execution evidence and any failures/fixes: [TR-005](../operations/cr-001-test-results.md).
