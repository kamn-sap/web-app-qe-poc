# Test design

- Design ID: `TD-007`
- Change request: `CR-003`
- Status: Draft
- Baseline: `dc1b76a4bcfedec2cffdc30fb0cdaa940de46df1`
- Related requirements: `REQ-006` (primary), `REQ-002`, `REQ-007`
- Related functions: `FUNC-004`, `FUNC-010`
- Quality viewpoints: `QV-008`, `QV-017`, `QV-019`, `QV-020`, `QV-022`, `QV-029`, `QV-031`
- Change analysis: [CR-003](../requirements/change-analysis-cr-003.md)
- Specifications: [requirements](../requirements/requirements-v1.0.md), [functional specifications](../specifications/functional-specifications-v1.0.md), [API](../architecture/api-specification-v1.0.yaml), [AWS integration](../architecture/aws-integration-v1.0.md), [database design](../architecture/database-design-v1.0.md)

## Scope and strategy

- Quality viewpoint rationale:
  - `QV-017`: successful processing and duplicate deliveries must produce the specified state without unexpected transitions.
  - `QV-019`: transient worker failures must be retried; repeated failures must be isolated by SQS redrive.
  - `QV-020`: terminal messages must be identifiable in the DLQ and through the agreed task status; this design does not assume a replay tool.
  - `QV-008`: verify the actual SQS queue redrive contract and DLQ delivery against the configured AWS Emulator.
  - `QV-022`: verify status persistence is owner-scoped and idempotency prevents an update from regressing completed state.
  - `QV-029`: verify specifications, API status, logs, tests, and execution evidence identify the same event outcome.
  - `QV-031`: use deterministic worker-level failure injection and bounded polling; do not add a failure hook to production code.
- In scope: normal event processing, transient retry followed by success, exhausted receive count and DLQ routing, duplicate delivery, status/API serialization, Compose queue initialization, and existing regression.
- Out of scope: task-event transactional outbox, send accepted but response lost recovery, manual DLQ replay/retention operations, and production AWS guarantees beyond the emulator contract unless separately approved.
- Test layers:
  - Backend Vitest: deterministic worker behavior with a test-only injected failure mechanism isolated from production entrypoint, persistence/idempotency behavior, and status serialization.
  - Backend/SQS integration: use the configured AWS Emulator to verify queue redrive policy and actual DLQ arrival, if the required redrive APIs are supported.
  - Playwright E2E: create a task and observe normal `processed` status in the task list and event-status API. Failure status presentation is verified through the API in Vitest, without E2E failure injection.
  - Regression: all existing backend tests and E2E cases `TC-018`–`TC-039`.
- Environment and test-data isolation: use unique task IDs and a dedicated test queue/DLQ or isolated Compose environment. Do not remove shared DynamoDB data/volumes. Poll state with explicit deadlines; no fixed sleep as an assertion.
- Approved retry policy: SQS `maxReceiveCount=3` (initial delivery plus two retries); `VisibilityTimeout=10` seconds; no progressive backoff.
- Approved queues: `task-created-events` main queue; `task-created-events-dlq` with `MessageRetentionPeriod=1209600` seconds (14 days).
- Approved idempotency: message body contains `eventId`; persist processed event IDs on the task item and guard state changes with a DynamoDB conditional update. Do not create a separate idempotency table.
- Approved statuses: `pending`, `retrying`, `processed`, `dlq`, `failed`; omit optional `processing`. Enqueue failure stays `failed` and returns `201`. Worker attempt 1 or 2 failure sets `retrying`; attempt 3 failure writes `dlq` before leaving the message unacknowledged for SQS redrive.
- Failure injection: Vitest-only worker runner/fake SQS or injected dependencies; no production failure hook. E2E covers real-queue success/status only.
- Residual edge case: if writing `eventStatus=dlq` fails on the third attempt, SQS may still move the message to DLQ while task status remains `retrying`; no repair mechanism is in scope.
- Evidence to collect: queue attributes and redrive policy; delivery/receive counts; eventual DLQ message; before/after DynamoDB item and API status; duplicate delivery result; exact test commands, commit SHA, failures and corrections in `TR-007`.

## Test conditions

| Condition | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Risk / rationale |
| --- | --- | --- | --- |
| Provisioned main queue has a redrive policy to `task-created-events-dlq`, `maxReceiveCount=3`, and `VisibilityTimeout=10`; DLQ retention is 14 days | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-031` | Ensures infra configuration, not application-only retry simulation, causes terminal isolation. |
| Valid event succeeds on initial delivery | `REQ-006` | `QV-017`, `QV-008` | Protects established normal event flow and API status. |
| A first-delivery transient failure is observed as `retrying` and a second attempt succeeds | `REQ-006` | `QV-017`, `QV-019`, `QV-031` | Proves automatic retry and observable intermediate state without a production failure hook. |
| Failure on all three receives sets `dlq` and SQS moves the message to the DLQ | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-020` | Detects misconfigured redrive, missing DLQ, or an incorrect count. |
| Duplicate delivery occurs while processing or after success | `REQ-006` | `QV-017`, `QV-022` | Confirms event effect is not repeated and successful state does not regress. |
| Task status endpoint and task list report the approved transitions, and updates remain owner-scoped | `REQ-002`, `REQ-006` | `QV-002`, `QV-022`, `QV-029` | Verifies observable and consistent state, including terminal handling. |
| Existing task creation, unavailable queue behavior, and TC-018–039 | `REQ-001`–`REQ-010` | `QV-017`, `QV-022`, `QV-029`, `QV-031` | Guards existing behavior and confirms updated status contract does not break consumers. |

## Test cases

| Test ID | Design (`TD-*`) | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-040` | `TD-007` | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-031` | Backend Vitest + SQS integration | High |
| `TC-041` | `TD-007` | `REQ-006` | `QV-017`, `QV-019`, `QV-031` | Backend Vitest | High |
| `TC-042` | `TD-007` | `REQ-006`, `REQ-007` | `QV-008`, `QV-019`, `QV-020` | SQS integration | High |
| `TC-043` | `TD-007` | `REQ-002`, `REQ-006` | `QV-017`, `QV-022` | Backend Vitest | High |
| `TC-044` | `TD-007` | `REQ-006` | `QV-002`, `QV-017`, `QV-029`, `QV-031` | E2E/Playwright | High |
| `TC-045` | `TD-007` | `REQ-001`–`REQ-010` | `QV-017`, `QV-022`, `QV-029`, `QV-031` | Backend Vitest + E2E | High |

### `TC-040` — Main queue and DLQ configuration

- Preconditions and data: Isolated Compose environment with `task-created-events` and `task-created-events-dlq` initialized using the approved policy.
- Steps:
  1. Read the main queue attributes.
  2. Read the DLQ attributes.
- Expected result (derived from `CR-003-AC-003`): Main queue attributes match `maxReceiveCount=3` and `VisibilityTimeout=10`; redrive target is `task-created-events-dlq`; DLQ retention is `MessageRetentionPeriod=1209600`.
- Cleanup: No shared resource mutation; use the isolated Compose project.
- Evidence: Returned SQS queue attributes and redrive policy.

### `TC-041` — Transient failure followed by retry success

- Preconditions and data: Unique task and deterministic Vitest-only worker runner; inject failure on receive 1 and success on receive 2. The injection mechanism must not be shipped as production code.
- Steps:
  1. Deliver the event and inject one processing failure.
  2. Observe `retrying` and invoke the next delivery using a bounded test runner.
  3. Allow the subsequent processing attempt to succeed and inspect the persisted status.
- Expected result (derived from `CR-003-AC-002`): The first failure changes persisted/API status to `retrying`; the second attempt records persisted/API status `processed` and is acknowledged only after the successful state write.
- Cleanup: Remove only the test task and isolated fake/queue state.
- Evidence: Attempt count/order, API and DynamoDB state transitions, and worker test output.

### `TC-042` — Retry exhaustion routes event to DLQ

- Preconditions and data: Isolated main queue/DLQ configured with the approved redrive policy; unique task; injected failure on all three receives, without changing production runtime behavior.
- Steps:
  1. Cause processing to fail on every delivery.
  2. Poll the main queue/DLQ and event-status API until redrive and terminal state are observable or the bounded deadline expires.
  3. Verify the event is no longer available from the main queue and is present in the DLQ.
- Expected result (derived from `CR-003-AC-003`): On receive 3 the worker writes `eventStatus=dlq` before returning an unacknowledged failure; SQS redrive moves the message to `task-created-events-dlq` after visibility expiration.
- Cleanup: Delete the test DLQ message and task; delete only isolated queues if the emulator test environment is disposable.
- Evidence: Receive count, DLQ message identity, main-queue absence, and persisted/API `dlq` status.
- Limitation: If the `dlq` DynamoDB update itself fails, SQS may still redrive the message while task status remains `retrying`; this is an accepted residual risk.

### `TC-043` — Duplicate event is idempotent

- Preconditions and data: A task with a unique event and a test runner capable of delivering the same message more than once, including a duplicate after successful processing.
- Steps:
  1. Process the event successfully.
  2. Redeliver the identical event and poll the task status.
  3. Verify any observable processing effect/idempotency record and message acknowledgment behavior.
- Expected result (derived from `CR-003-AC-004`): The effective event processing occurs at most once; duplicate delivery is safely acknowledged, does not create duplicate state/effects, and does not regress the successful status.
- Cleanup: Delete the test task and isolated delivery state.
- Evidence: Duplicate deliveries, durable idempotency state or effect count, and final task status.
- Expected persisted idempotency evidence: `processedEventIds` on the task item contains the event ID once; duplicate delivery does not append another copy or regress `processed`.

### `TC-044` — E2E event status visibility

- Preconditions and data: Isolated E2E environment, authenticated user, unique task.
- Steps:
  1. Create a task in the browser and verify its event status updates by bounded polling.
  2. Verify the task list and event-status API show the same final state.
- Expected result (derived from `CR-003-AC-001`): The normal real-queue flow eventually displays `processed`; retry/DLQ failure injection is restricted to Vitest.
- Cleanup: Delete only test-created tasks/messages.
- Evidence: Playwright assertions and JUnit/HTML artifacts.

### `TC-045` — Regression of TC-018 through TC-039

- Preconditions and data: Existing isolated Compose test environment with test data isolation.
- Steps:
  1. Run the entire backend Vitest suite, including CR-003 worker cases.
  2. Run all Playwright E2E cases, including `TC-018`–`TC-039`.
- Expected result: No existing failing test is removed, skipped, weakened, or given an unapproved expected result. The established queue-unavailable behavior remains unchanged unless explicitly approved otherwise.
- Cleanup: Existing per-test cleanup.
- Evidence: Exact commands, outcomes, and failures/fixes in `TR-007`.

## Coverage and gaps

- Covered concerns: normal processing, retry and eventual success, receive-limit redrive, DLQ visibility, duplicate delivery, status observability, and regression.
- Retry count, delay, DLQ, idempotency, status, enqueue-failure, and test-injection policy decisions are recorded in [CR-003](../requirements/change-analysis-cr-003.md).
- Emulator support for SQS redrive policy and DLQ operations is not established by the current baseline. Verify it directly; do not replace AWS Emulator with another service if unsupported.
- At-most-once behavior applies to the current DynamoDB event-processing effect; future events must use unique event IDs and the same conditional state-update convention.
- Residual risk: if the terminal DynamoDB status update fails immediately before redrive, DLQ message presence and API `eventStatus` can disagree; no repair mechanism is in scope.
- Not covered: transactional outbox for task persistence/enqueue, send-accepted/response-lost recovery, production AWS fidelity, and manual DLQ replay.
