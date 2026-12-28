# Phase 3 E2E test design

- Design ID: `TD-004`
- Change request: `PHASE3-E2E-CI`
- Status: Draft
- Baseline: `v1.0.0`; application behavior and v1.0 specifications are out of scope.
- Related designs: [TD-002](./v1.0-test-design.md), [TD-003](./aws-emulator-f009-f010-test-design.md)
- Requirements: `REQ-001`–`REQ-009`
- Functions: `FUNC-001`–`FUNC-010`
- Quality viewpoints: `QV-001`, `QV-002`, `QV-008`, `QV-011`, `QV-012`, `QV-017`, `QV-021`, `QV-022`, `QV-029`, `QV-031`
- Specifications: [requirements v1.0](../requirements/requirements-v1.0.md), [functional specifications v1.0](../specifications/functional-specifications-v1.0.md), [API v1.0](../architecture/api-specification-v1.0.yaml), [AWS integration v1.0](../architecture/aws-integration-v1.0.md)

## Scope and strategy

- In scope: Playwright browser tests against the Docker Compose frontend; authentication, task CRUD/search/validation, owner scoping, attachment lifecycle under CR-002's 5 MiB / allowed Content-Type contract, and asynchronous event status; CI checks and failure evidence.
- Out of scope: Changes to application code or v1.0 contracts; performance, accessibility/usability scoring, browser compatibility matrices, production AWS/IAM fidelity, and failure-recovery guarantees without approved acceptance criteria.
- Test layers: E2E for user-visible workflows and browser-triggered attachment transfer; existing API/integration cases `TC-012`–`TC-017` remain the lower-layer coverage for emulator boundaries and service outages.
- Environment: CI runs a Playwright container sharing the Compose frontend's network namespace and targets `http://localhost:5173` (Vite rejects the Compose service hostname by default); local execution may target a Compose frontend by default or a separately started frontend via `E2E_BASE_URL`.
- Authentication: Use seed credentials supplied through the Compose environment. For owner isolation only, a test-only signed session for a distinct owner is created using the configured test JWT secret; it is not a second-user login test.
- Test data: Generate a unique run marker per case, create only that case's tasks, and clean up those tasks through the authenticated API in teardown. Attachment cleanup is performed by deleting its owning task. The fixed seed task is not used or modified.
- Asynchronous behavior: Wait for the task's `eventStatus` to become `processed` with a finite 30-second deadline; deadline expiry is a failure.
- Observability: On failure retain screenshot, video, Trace, JUnit/HTML reports, and backend/worker Compose logs. Do not include credentials or file content in logs.

## Test conditions

| Condition | Requirement (`REQ-*`) | Function (`FUNC-*`) | Quality viewpoint (`QV-*`) | Risk / rationale |
| --- | --- | --- | --- | --- |
| Successful login, rejected credentials, and logout invalidating the session | `REQ-001` | `FUNC-001`, `FUNC-002` | `QV-021`, `QV-012` | Verify authentication state through the browser and protected application. |
| Create, edit, and delete an owned task | `REQ-002`, `REQ-004`, `REQ-006` | `FUNC-004`–`FUNC-006` | `QV-001`, `QV-002`, `QV-022` | Verify visible state matches successful operations. |
| Case-insensitive partial search of title and description | `REQ-003` | `FUNC-003`, `FUNC-007` | `QV-002`, `QV-021` | Search must remain owner-scoped and match the API/UI contract. |
| Title and description valid/invalid length boundaries | `REQ-004` | `FUNC-008` | `QV-002`, `QV-012`, `QV-022` | Catch invalid acceptance and valid-value rejection in UI validation. |
| Distinct owner cannot see or mutate another owner's task | `REQ-002` | `FUNC-003`, `FUNC-005`, `FUNC-006` | `QV-021`, `QV-022` | Prevent disclosure or unauthorized change through browser requests. |
| Upload, download, and delete allowed attachment; reject disallowed type and file above 5 MiB | `REQ-005` | `FUNC-009` | `QV-008`, `QV-011`, `QV-021`, `QV-022` | Verify the browser flow reaches S3-compatible storage and preserves bytes under CR-002. |
| Newly registered task reaches processed event state | `REQ-006` | `FUNC-004`, `FUNC-010` | `QV-008`, `QV-017`, `QV-031` | Verify observable asynchronous completion, not a fixed delay. |
| Repeatable isolated execution and diagnosable failure | `REQ-007`–`REQ-009` | `FUNC-001`–`FUNC-010` | `QV-029`, `QV-031` | Ensure CI uses Compose services, unique test data, and retrievable evidence. |

## Test cases

| Test ID | Requirement (`REQ-*`) | Function (`FUNC-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-018` | `REQ-001` | `FUNC-001` | `QV-021` | E2E | High |
| `TC-019` | `REQ-001` | `FUNC-001` | `QV-021`, `QV-012` | E2E | High |
| `TC-020` | `REQ-001` | `FUNC-002` | `QV-021` | E2E | High |
| `TC-021` | `REQ-002`, `REQ-004`, `REQ-006` | `FUNC-004`–`FUNC-006` | `QV-001`, `QV-002`, `QV-022` | E2E | High |
| `TC-022` | `REQ-003` | `FUNC-003`, `FUNC-007` | `QV-002`, `QV-021` | E2E | High |
| `TC-023` | `REQ-004` | `FUNC-008` | `QV-002`, `QV-012`, `QV-022` | E2E | High |
| `TC-024` | `REQ-002` | `FUNC-003`, `FUNC-005`, `FUNC-006` | `QV-021`, `QV-022` | E2E | High |
| `TC-025` | `REQ-005` | `FUNC-009` | `QV-008`, `QV-011`, `QV-021`, `QV-022` | E2E | High |
| `TC-026` | `REQ-006` | `FUNC-004`, `FUNC-010` | `QV-008`, `QV-017`, `QV-031` | E2E | High |

### `TC-018` — Login success

- Preconditions and data: Compose services are ready; seed credentials are available as environment variables.
- Steps: Open the frontend, sign in with valid seed credentials.
- Expected result: The task list is shown for the authenticated username.
- Cleanup: Clear the browser context.
- Evidence: Playwright result and failure artifacts.

### `TC-019` — Login failure

- Preconditions and data: Unauthenticated browser context.
- Steps: Submit an invalid password for the configured seed username.
- Expected result: Authentication is rejected and the task list is not shown.
- Cleanup: Clear the browser context.
- Evidence: Playwright result and failure artifacts.

### `TC-020` — Logout

- Preconditions and data: Authenticated seed user.
- Steps: Select logout, then attempt to reopen the protected task list in the same browser context.
- Expected result: The login form is shown and protected task data is not available.
- Cleanup: Clear the browser context.
- Evidence: Playwright result and failure artifacts.

### `TC-021` — Task CRUD

- Preconditions and data: Authenticated seed user; unique case marker.
- Steps: Create a task, edit its title/description, then delete it and accept the application's confirmation.
- Expected result: Each successful operation is reflected in the task list; deleted task is absent.
- Cleanup: Delete any remaining task containing the unique marker using the authenticated API.
- Evidence: Playwright result and failure artifacts.

### `TC-022` — Task search

- Preconditions and data: Authenticated seed user; two unique tasks with distinct marker terms in title and description.
- Steps: Search by title fragment, description fragment with different casing, and a non-matching term.
- Expected result: Matching tasks appear for case-insensitive partial matches; the non-matching task is absent from results.
- Cleanup: Delete both tasks using the authenticated API.
- Evidence: Playwright result and failure artifacts.

### `TC-023` — Input validation boundaries

- Preconditions and data: Authenticated seed user.
- Steps: Submit title lengths 1, 120, 0 after trimming, and 121; submit empty, 2,000, and 2,001-code-point descriptions.
- Expected result: Valid values are accepted; invalid values display validation errors and do not create tasks. These limits and trim/code-point rules come from `REQ-004` / `FUNC-008`.
- Cleanup: Delete accepted tasks using the authenticated API.
- Evidence: Playwright result and failure artifacts.

### `TC-024` — Owner authorization boundary

- Preconditions and data: Create a task owned by the seed user. Create a second browser context with a test-only signed session whose owner ID is distinct from the seed user's ID.
- Steps: As the second principal, load the list, then attempt to retrieve, edit, and delete the seed user's task.
- Expected result: The other user's task is absent from the list; direct resource operations return `404`; the seed user's data remains unchanged.
- Cleanup: Delete the task as its owner and clear both browser contexts.
- Evidence: Playwright assertions and failure artifacts.

### `TC-025` — Attachment lifecycle

- Preconditions and data: Authenticated seed user; unique task; binary file with known bytes.
- Steps: Upload a permitted Content-Type file no larger than 5 MiB, download it through the displayed attachment control and compare exact bytes, then delete it. Also submit a non-permitted Content-Type and a file of 5 MiB + 1 byte.
- Expected result: The permitted file is listed and downloaded byte-for-byte, deletion removes it, and disallowed type/oversized files are rejected. Exact 5 MiB acceptance and API type enforcement are covered by `TD-006` / `TC-033`–`TC-036`.
- Cleanup: Delete the task and any remaining attachments using the authenticated API.
- Evidence: Playwright result, downloaded bytes comparison, and failure artifacts.

### `TC-026` — Asynchronous event completion

- Preconditions and data: Authenticated seed user; Compose worker and AWS Emulator are ready.
- Steps: Create a uniquely named task and observe its event status with bounded polling for at most 30 seconds.
- Expected result: The displayed state reaches `processed` before the deadline; timeout or `failed` is a test failure.
- Cleanup: Delete the task using the authenticated API.
- Evidence: Status observations, Playwright result, and backend/worker logs on failure.

## Coverage, gaps, and open questions

- Covered: Primary browser workflows, form boundary validation, owner isolation at the signed-session authorization boundary, browser-mediated S3 attachment lifecycle, and visible asynchronous completion.
- Existing lower-layer coverage retained: `TC-012`–`TC-017` in TD-003 cover Compose/AWS initialization, attachment lifecycle, dependency outages, API smoke, and backend regressions. CR-002 boundary/type expectations are in `TD-006`.
- Not covered: A second user logging in with independent credentials; a second-account seed/provisioning interface is absent in the v1.0 contract, and application changes are prohibited. `TC-024` therefore validates authorization using a test-only signed principal and does not claim second-user authentication coverage.
- Not covered: Performance, accessibility audit, cross-browser matrix, production AWS/IAM security, retry/DLQ/idempotency, and partial-failure recovery because v1.0 has no approved acceptance criteria for these concerns or the AWS Emulator does not provide production fidelity.
- Open questions: Approve a supported test-only second-user provisioning/authentication mechanism if a true second-account login test is required; define performance/accessibility/browser-matrix acceptance criteria if those are required.
