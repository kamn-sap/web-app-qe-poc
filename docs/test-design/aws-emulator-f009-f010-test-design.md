# AWS Emulator F009/F010 test design

- Design ID: `TD-003`
- Change request: `AWS-EMULATOR-F009-F010`
- Status: Draft
- Requirements: `REQ-002`, `REQ-005`, `REQ-006`, `REQ-007`
- Functions: `FUNC-004`, `FUNC-006`, `FUNC-009`, `FUNC-010`
- Quality viewpoints: `QV-008`, `QV-017`, `QV-019`, `QV-021`, `QV-022`, `QV-029`, `QV-031`
- Related specifications: [requirements v1.0](../requirements/requirements-v1.0.md), [functional specifications v1.0](../specifications/functional-specifications-v1.0.md), [AWS integration v1.0](../architecture/aws-integration-v1.0.md), [TD-002](./v1.0-test-design.md)

## Scope and strategy

- In scope: Compose startup and AWS resource initialization; real S3 attachment upload, download, and delete; real SQS send/receive/worker processing; bounded event-status polling; stopped-emulator failure behavior; existing backend regressions.
- Out of scope: AWS IAM/security verification, production service fidelity, retry/DLQ/idempotency guarantees, partial-success compensation, load testing, and browser E2E. The approved v1.0 specification does not define their acceptance criteria.
- Test layers: Compose environment/integration, API integration via Vitest and smoke script, and one controlled service-outage run.
- Environment and isolation: dedicated Compose services and test tasks/files with UUID-based names; execute in a disposable local test environment. The emulator's in-memory state is not persistent. Tests delete their own tasks and attachments; do not remove existing volumes or unrelated files.
- Async: poll the event status endpoint for up to 30 seconds at 200 ms intervals; a fixed sleep or deadline expiry is not a pass.
- Evidence: exact commands and exit codes, Compose service state, observed API statuses/content, worker outcome, emulator/backend logs on failure, source commit SHA, and any failed attempt/fix in `TR-003`.

## Test conditions

| Condition | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Risk / rationale |
| --- | --- | --- | --- |
| Compose readiness and idempotent creation of required bucket and queue | `REQ-007` | `QV-029`, `QV-031` | App/worker must not start before S3/SQS resources are usable. |
| Attachment upload, byte-exact download, delete, metadata removal, and post-delete `404` | `REQ-005` | `QV-008`, `QV-021`, `QV-022`, `QV-031` | Verify actual S3 compatibility, authorization boundary, and DynamoDB/S3 observable consistency for the success path. |
| Task creation event and worker processing to `processed` | `REQ-006` | `QV-008`, `QV-017`, `QV-031` | Verify actual SQS send/receive/delete and persisted event state without fixed sleeps. |
| S3 outage during upload | `REQ-005` | `QV-019`, `QV-022` | Dependency outage must produce `503`, not a generic error or success-shaped response. |
| SQS outage during task registration | `REQ-006` | `QV-019`, `QV-022` | Preserve the saved task and expose `eventStatus=failed`. |
| Existing F001–F008 behavior and API smoke regressions | `REQ-001`–`REQ-004`, `REQ-007` | `QV-021`, `QV-022`, `QV-031` | New dependencies and Compose startup must not regress core application behavior. |

## Test cases

| Test ID | Design (`TD-*`) | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-012` | `TD-003` | `REQ-007` | `QV-029`, `QV-031` | Compose/integration | High |
| `TC-013` | `TD-003` | `REQ-005` | `QV-008`, `QV-021`, `QV-022`, `QV-031` | API/integration | High |
| `TC-014` | `TD-003` | `REQ-006` | `QV-008`, `QV-017`, `QV-031` | API/integration | High |
| `TC-015` | `TD-003` | `REQ-005` | `QV-019`, `QV-022` | API/integration | High |
| `TC-016` | `TD-003` | `REQ-006` | `QV-019`, `QV-022` | API/integration | High |
| `TC-017` | `TD-003` | `REQ-001`–`REQ-004`, `REQ-007` | `QV-021`, `QV-022`, `QV-031` | Vitest/API smoke | High |

### `TC-012` — Compose readiness and AWS resource initialization

- Preconditions and data: Docker/Compose available; disposable test environment.
- Steps: Run `docker compose config --quiet`, then `docker compose up --build -d`; inspect `docker compose ps` and initializer logs. Repeat startup without deleting the emulator volume.
- Expected result: Frontend, backend, worker, DynamoDB Local, and AWS Emulator become available; bucket `task-attachments` and queue `task-created-events` are initialized; a repeated initialization succeeds without destructive errors.
- Cleanup: Stop only this change's Compose project after evidence collection; preserve unrelated data and volumes.
- Evidence: Compose config, service health/state, initializer output, and exact package/image build result.

### `TC-013` — S3 attachment lifecycle

- Preconditions and data: Authenticated owner, owned task, AWS Emulator initialized; unique binary content and filename.
- Steps: Attempt a 5 MiB + 1 byte upload with a permitted Content-Type; upload permitted attachments; download one and compare exact bytes/content type; delete both; query task and try downloading a deleted attachment. `TD-006` adds exact 5 MiB acceptance and Content-Type allowlist cases.
- Expected result: Oversized upload returns `400` without creating metadata; both valid uploads return `201`; downloaded bytes/content type match; each delete returns `204`; metadata is removed and subsequent download returns `404`.
- Cleanup: Delete the task and any remaining test attachment.
- Evidence: API status/body, content hash/size, and test cleanup outcome.

### `TC-014` — SQS event processing

- Preconditions and data: Authenticated owner, AWS Emulator and worker ready.
- Steps: Register a uniquely titled task; poll `GET /api/tasks/{taskId}/events` every 200 ms for at most 30 seconds.
- Expected result: Task registration succeeds and status reaches `processed` before deadline; worker acknowledges the processed message. Pending at deadline is failure.
- Cleanup: Delete the test task.
- Evidence: API response, observed status/time sequence, and relevant worker log.

### `TC-015` — S3 outage

- Preconditions and data: Running backend and DynamoDB Local; stop only `aws-emulator` using Compose after the services have become ready; authenticated user and owned task.
- Steps: Upload a file while the emulator is stopped.
- Expected result: HTTP `503`, dependency-unavailable error, and no successful attachment response/metadata.
- Cleanup: Restore `aws-emulator`; remove the test task after dependencies recover.
- Evidence: stop/start commands and exit codes, API status/body, and backend log.

### `TC-016` — SQS outage

- Preconditions and data: Running backend and DynamoDB Local; stop only `aws-emulator` while backend remains available; authenticated user.
- Steps: Register a task; query its event-status endpoint.
- Expected result: Task is saved (`201`); response and status endpoint expose `eventStatus=failed`/`failed`. DynamoDB failure is not expected and must not be reported as a pass.
- Cleanup: Restore `aws-emulator`; delete the test task.
- Evidence: stop/start commands and exit codes, task/status responses, backend log.

### `TC-017` — Existing backend and smoke regressions

- Preconditions and data: All Compose dependencies ready; disposable local test environment.
- Steps: Run `docker compose run --rm backend npm test`, backend typecheck, frontend build, and `docker compose exec backend npm run smoke:api`.
- Expected result: Existing functional tests pass without weakening expectations; Vitest and the API smoke exercise successful S3/SQS paths against AWS Emulator; the smoke script reports failures on API, worker, or dependency errors.
- Cleanup: Remove only UUID-based test data created by the suite/smoke.
- Evidence: Exact command outputs and exit codes in `TR-003`.

## Coverage and gaps

- Covered concerns: success/failure, persistence, integration interoperability, task ownership regression, service startup/readiness, and observable error/state behavior.
- Not covered: performance, security testing, IAM policy behavior, emulator/AWS equivalence beyond exercised operations, retry/DLQ/duplicate delivery, and S3/DynamoDB partial-failure recovery. No acceptance criteria for these are approved in v1.0.
- Open questions: package release pinning; retry/DLQ/idempotency and visibility-timeout policies; compensation for S3/DynamoDB partial success. Track in the change analysis and PR; do not infer decisions.
