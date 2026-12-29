# Change request

- Issue: [#12](https://github.com/kamn-sap/web-app-qe-poc/issues/12) — `CR-003` (closed; retrospective traceability record)
- Requester: User
- Date: 2026-12-29

## Background and problem

`FUNC-010` currently records worker success as `eventStatus=processed`; enqueue failure is reported as `failed`. The queue has no documented redrive policy, worker processing has no durable duplicate guard, and the API cannot distinguish a retry from terminal dead-lettering. A transient worker failure can therefore leave an event unprocessed without a defined recovery path.

## Requested change

- Retry worker processing three total receives (initial delivery plus two retries), with a fixed 10-second SQS visibility timeout.
- Move events failing on the third receive to `task-created-events-dlq` through SQS redrive policy; retain messages for 14 days.
- Include a unique `eventId` in each task-created message and use a conditional DynamoDB update plus task-item `processedEventIds` to make processing idempotent.
- Report `pending`, `retrying`, `processed`, `dlq`, and `failed` through `eventStatus`; use `failed` only for enqueue failure.
- Provision both queues and the redrive policy in `aws-emulator-init`; preserve task creation's enqueue-failure contract (`201` and `failed`).

## Acceptance criteria

| ID | Given / condition | When / action | Then / observable outcome |
| --- | --- | --- | --- |
| CR-003-AC-001 | A valid task-created event is enqueued and its task exists | The worker receives and processes it | The task reaches `processed`; the message is acknowledged and `eventId` is persisted once in `processedEventIds`. |
| CR-003-AC-002 | A worker attempt fails transiently on receive 1 | SQS redelivers after 10 seconds | Status becomes `retrying`; a subsequent successful receive records `processed` and acknowledges the message. |
| CR-003-AC-003 | Processing fails on all 3 receives | SQS redrive policy moves the message | Worker records `dlq` before leaving the message unacknowledged; message moves to `task-created-events-dlq`, configured for 14-day retention. |
| CR-003-AC-004 | The same `eventId` is delivered more than once after successful processing | Worker handles the duplicate | No duplicate processed ID/state effect is recorded; duplicate is acknowledged and status remains `processed`. |
| CR-003-AC-005 | Existing task creation, queue-unavailable behavior, event API, and unrelated application behavior are exercised | Regression tests run | Enqueue failure remains HTTP `201` with `eventStatus=failed`; other established behavior remains unchanged. |

# Change request analysis

- Change ID: `CR-003`
- Request: Improve reliability of SQS event processing with retries, DLQ handling, and idempotency
- Requester: User
- Date: 2026-12-29
- Status: Draft
- Baseline: `main` at `dc1b76a4bcfedec2cffdc30fb0cdaa940de46df1`
- Requirements: [requirements-v1.0.md](./requirements-v1.0.md)
- Functional specifications: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- AWS integration: [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md)
- Database: [database-design-v1.0.md](../architecture/database-design-v1.0.md)
- Worker: `backend/src/worker.ts`
- Test design: [TD-007](../test-design/cr-003-test-design.md)

## Traceability and impact

- Related requirements:
  - `REQ-006` is the directly affected requirement: extend asynchronous event handling to cover bounded retries, DLQ routing, duplicate safety, and observable processing state.
  - `REQ-002` remains applicable because event status updates must remain owner/task scoped.
  - `REQ-007` remains applicable because queue and DLQ initialization is part of the Compose environment.
- Related functions:
  - `FUNC-010` is directly affected: retry, dead-letter, idempotency, and status semantics.
  - `FUNC-004` is regression-relevant because task creation enqueues the event and reports initial status.
  - `FUNC-003` and the task event-status endpoint are regression-relevant because status is returned to clients.
- Affected interfaces and data:
  - `GET /api/tasks/{taskId}/events` and task-list status serialization expose the updated status vocabulary.
  - DynamoDB `eventStatus` gains retry/DLQ states and a `processedEventIds` task attribute records idempotency keys; no separate table is added.
  - SQS main queue creation gains a redrive policy and requires a separately provisioned DLQ.
- Quality viewpoints:
  - `QV-017` (Reliability / Faultlessness): retry and duplicate processing must not produce an unexpected state.
  - `QV-019` (Reliability / Fault tolerance): transient processing failures must be tolerated and terminal failures isolated.
  - `QV-020` (Reliability / Recoverability): dead-lettered messages must be identifiable for later recovery; no recovery/replay operation is assumed by this change.
  - `QV-008` (Compatibility / Interoperability): SQS receive, visibility, redrive, and DLQ behavior must match the service contract supported by AWS Emulator.
  - `QV-022` (Security / Integrity): state updates must be consistent and duplicate delivery must not regress state.
  - `QV-029` (Maintainability / Analysability): retry and terminal states must be traceable in API state, logs, specifications, and test evidence.
  - `QV-031` (Maintainability / Testability): retry/DLQ outcomes and failure injection must be reproducible without a production-only test hook.
- Regression areas:
  - Backend Vitest task creation/SQS tests and worker processing behavior.
  - E2E `TC-018`–`TC-039`, especially `TC-021` task creation, `TC-026` event polling, `TC-032` task status display, and full `TC-039` regression.
- Affected specifications:
  - [requirements-v1.0.md](./requirements-v1.0.md): revise `REQ-006` and revision history for CR-003.
  - [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md): revise `FUNC-004`/`FUNC-010`, status vocabulary, and event transitions.
  - [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md): document main/DLQ queues, redrive settings, retry and acknowledgment flow, and emulator limitations.
  - [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml): document `eventStatus` values and event response schema.
  - [database-design-v1.0.md](../architecture/database-design-v1.0.md): document `processedEventIds` and status schema.

## Open questions and constraints

| Question / constraint | Impact if unresolved | Decision / owner |
| --- | --- | --- |
| What maximum receive count (including the initial delivery) defines the retry limit? | Determines redrive policy, total attempts, API status transition timing, and test assertions. | ✅ Decided: `maxReceiveCount=3` (initial delivery plus two retries); 3rd failed receive is terminal. |
| What retry delay/backoff is required, and should it be a fixed SQS visibility timeout or an increasing schedule? | Defines retry cadence and whether standard SQS redrive alone meets the policy. | ✅ Decided: fixed `VisibilityTimeout=10` seconds; no exponential backoff. |
| What DLQ queue name and retention period should be used? | Changes Compose resource names, redrive target, initialization, and operational handling. | ✅ Decided: use existing main queue name `task-created-events`, DLQ `task-created-events-dlq`, retention `1209600` seconds (14 days). |
| What idempotency key and persistence strategy are approved (task ID/event ID, conditional task-status update, or a separate durable record)? | Affects duplicate guarantees, database schema, recovery after partial success, and race handling. | ✅ Decided: event `eventId` in message body; conditional update and processed event IDs on the task item; no separate table. |
| What exact `eventStatus` values and transitions should clients observe for a message that reaches the DLQ? | Determines API compatibility and whether the worker, a DLQ consumer, or another mechanism must record terminal DLQ state. | ✅ Decided: `pending`, `retrying`, `processed`, `dlq`, `failed`; omit optional `processing`. Worker writes `dlq` on the third failed receive before redrive. |
| How should tests inject a transient failure without leaving a test hook in production code? | Determines whether a test-only worker build/runner or an existing service fault-control mechanism is needed. | ✅ Decided: Vitest-only worker runner/fake SQS or injected dependencies; E2E tests normal real-queue processing/status only. No production failure hook. |
| Does enqueue failure continue to use `failed`, independent of worker retry/DLQ states? | Determines compatibility of `FUNC-004`, event API clients, and existing outage tests. | ✅ Decided: preserve current behavior; task creation returns `201` with `eventStatus=failed`. |
| How is API-visible `dlq` status written without a DLQ consumer? | The status update can fail immediately before SQS redrive; no automatic correction is available. | ✅ Decided: worker writes `dlq` on the 3rd failed receive before leaving the message unacknowledged; no separate DLQ consumer. If that DynamoDB update fails, the DLQ message may coexist with `eventStatus=retrying`; record as residual risk, no repair mechanism in CR-003. |
| What happens when a task is deleted before its event is processed? | The task cannot retain a status update; the message may continue through retry and redrive without a corresponding API-visible task status. | ❓ Not specified; no task-delete recovery or special acknowledgment behavior is introduced by this change. |
| Does AWS Emulator support the required SQS redrive attributes and receive count? | If unsupported, DLQ behavior cannot be validated in this environment. | 🔍 Verify during implementation; do not substitute another emulator. |

## Implementation gate

The policy decisions needed to implement and assert this change are recorded above. AWS Emulator support for SQS redrive must be verified; do not substitute another emulator.
