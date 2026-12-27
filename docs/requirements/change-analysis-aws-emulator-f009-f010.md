# AWS Emulator F009/F010 change analysis

- Change ID: `AWS-EMULATOR-F009-F010`
- Request: Add AWS Emulator integration and verify F009/F010
- Date: 2026-12-27
- Status: Draft
- Requirements: `REQ-002`, `REQ-005`, `REQ-006`, `REQ-007`
- Functions: `FUNC-004`, `FUNC-006`, `FUNC-009`, `FUNC-010`
- Related specifications: [requirements v1.0](./requirements-v1.0.md), [functional specifications v1.0](../specifications/functional-specifications-v1.0.md), [AWS integration v1.0](../architecture/aws-integration-v1.0.md), [TD-002](../test-design/v1.0-test-design.md)

## Background and problem

The v1.0 application has S3 and SQS SDK clients with endpoint injection, but Compose does not start those dependencies. `TR-002` records F009 upload/download/delete and F010 worker processing as unverified. The attachment error path also needs to translate an S3 transport/service failure to the specified `503`, rather than the generic `500`.

AWS's official [`aws/aws-emulator` README](https://github.com/aws/aws-emulator) and [AWS Emulator User Guide](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html) confirm an AWS API emulator; its [Docker guide](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html) requires building an image from AWS's published package because AWS does not publish a prebuilt image. The [fidelity guide](https://docs.aws.amazon.com/emulator/latest/userguide/fidelity.html) describes per-operation support and gaps. Compose integration will use the existing S3/SQS endpoint variables, the emulator-generated TLS certificate and credentials, and a one-shot resource initializer.

## Requested change and acceptance criteria

| ID | Given / condition | When / action | Then / observable outcome |
| --- | --- | --- | --- |
| AC-001 | Docker Compose and its build prerequisites are available. | `docker compose up --build -d` starts the stack. | Frontend, backend, worker, DynamoDB Local, and AWS Emulator start; the initializer creates bucket `task-attachments` and queue `task-created-events` before backend/worker use them. |
| AC-002 | An authenticated user owns a task and AWS Emulator is healthy. | Upload, download, then delete an attachment through the API. | S3-backed content round-trips byte-for-byte; delete returns `204`, removes attachment metadata, and subsequent access returns `404`. |
| AC-003 | AWS Emulator and worker are healthy. | Register a task and query event status with bounded polling. | The event is sent to SQS, processed by the worker, and the API reports `processed` before the polling deadline. |
| AC-004 | AWS Emulator is stopped while the application remains running. | Upload an attachment and register a task. | Upload returns `503` without a success-shaped attachment response; task registration remains successful with `eventStatus=failed` visible from the status API. |
| AC-005 | The changed backend and Compose are used. | Run the existing Vitest suite and API smoke script. | Existing regression checks remain valid and both scripts exercise the S3/SQS success paths against the running emulator; the smoke script also supports the stopped-emulator failure check. |
| AC-006 | The implementation and test run are complete. | Update specifications and operations evidence. | AWS integration, F009/F010 verification status, and `TR-003` accurately describe the actual environment, commands, commit SHA, outcomes, failures, and fixes. |
| AC-007 | Any limit or behavior remains unspecified by the v1.0 documents. | Prepare the PR. | Record it as an open decision; do not select a substitute emulator or invent retry, DLQ, or partial-success guarantees. |

## Traceability and impact

- Requirements: affected `REQ-005`, `REQ-006`, `REQ-007`; regression `REQ-002`; unchanged `REQ-001`, `REQ-003`, `REQ-004`, `REQ-008`, `REQ-009`.
- Functions: affected `FUNC-009`, `FUNC-010`; related regression `FUNC-004`, `FUNC-006`; `FUNC-001`–`FUNC-003`, `FUNC-005`, `FUNC-007`, `FUNC-008` unchanged.
- Interfaces/data: preserve S3/SQS endpoint injection and API contracts; provision `task-attachments` and `task-created-events`; task attachment metadata and `eventStatus` retain their v1.0 shapes.
- Quality viewpoints: `QV-008` interoperability, `QV-017` faultlessness, `QV-019` fault tolerance, `QV-021` confidentiality, `QV-022` integrity, `QV-029` analysability, `QV-031` testability.
- Affected artifacts: Compose, AWS/overall architecture, API and database descriptions, F009/F010 functional-specification verification notes, requirement constraints, test designs, backend attachment error mapping, Vitest/API smoke tests, and a new `TR-003`.
- Regression areas: Compose readiness/initialization, Node.js TLS trust, DynamoDB persistence, user/task ownership checks, task deletion, event-state transitions, test cleanup.

## Official documentation review

- AWS Emulator is an official AWS project and supports modeled AWS APIs; an unimplemented API returns HTTP `501` (`NotImplemented`).
- The official Docker guide says AWS does not publish a prebuilt image; build from its Linux package and set the container bind address to `0.0.0.0`.
- The official SDK guide uses a single HTTPS endpoint, generated per-run SigV4 credentials, and a generated CA certificate; S3 requests must use path-style addressing with an IP endpoint. The app already uses path-style S3 requests. Compose must inject the emulator credentials and trust its CA without changing the SDK connection mechanism.
- Emulator resources are in memory and are lost when the emulator stops. Telemetry is enabled by default; the Compose service will disable it.

## Open questions and constraints

| Question / constraint | Impact if unresolved | Decision / owner |
| --- | --- | --- |
| What exact AWS Emulator package release should be pinned for future reproducible builds? The official Docker instructions currently download `LTS/latest`. | A later image rebuild may use a newer emulator build. The selected official package is documented; release pinning is a follow-up decision. | Open; project owner |
| What retry, dead-letter queue, duplicate-event/idempotency, and visibility-timeout guarantees are required? | This change verifies the existing one-message success behavior and explicit enqueue failure only; it does not establish delivery guarantees. | Open; requirements owner |
| What compensation is required if S3 object mutation succeeds but DynamoDB metadata mutation fails? | A partial operation can leave an orphaned object or stale metadata; current v1.0 acceptance criteria do not define recovery. | Open; requirements owner |
| AWS Emulator explicitly is not a security-testing or production service, and it does not evaluate AWS IAM policies. | Passing these integration checks does not verify IAM policy behavior, production fidelity, or security. | Constraint; test owner |
| AWS Emulator keeps S3/SQS resources only in memory. | Restarting the emulator loses the bucket's contents and queue messages; the initializer recreates the bucket and queue, but does not restore file/task data. | Constraint; operations owner |

## Verification approach

Use [TD-003](../test-design/aws-emulator-f009-f010-test-design.md): Compose initialization, API-level S3 upload/download/delete, bounded-poll SQS processing, and a real stopped-emulator failure check. Run the existing regression suite and frontend/backend checks as applicable. Record actual command output and the tested source commit in `TR-003`; report any unavailable test as not run.
