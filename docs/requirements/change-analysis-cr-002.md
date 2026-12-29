# Change request analysis

- Change ID: `CR-002`
- GitHub Issue: [#14](https://github.com/kamn-sap/web-app-qe-poc/issues/14) (closed; retrospective traceability record)
- Request: Change attachment size limit and restrict permitted Content-Type values
- Requester: User
- Date: 2026-12-28
- Status: Draft
- Baseline: `v1.0.0` (`ac147a1406ea7d2a7501cb23d3bf56d143f35aab`)
- Requirements: [requirements-v1.0.md](./requirements-v1.0.md)
- Functional specifications: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- AWS integration: [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md)
- Database: [database-design-v1.0.md](../architecture/database-design-v1.0.md)
- Test design: [TD-006](../test-design/cr-002-test-design.md)

## Background and problem

`REQ-005` currently permits any file up to 10 MiB. The requester wants a smaller upload ceiling and a defined set of file media types for S3-backed task attachments.

## Requested change

- Change the maximum size for a new attachment upload from 10 MiB to 5 MiB.
- Permit `image/png`, `image/jpeg`, `application/pdf`, and `text/plain` Content-Type values for new uploads.
- Preserve the existing attachment lifecycle and S3 error behavior except where the requested upload validation changes them.

## Acceptance criteria

| ID | Given / condition | When / action | Then / observable outcome |
| --- | --- | --- | --- |
| CR-002-AC-001 | An authenticated user owns a task and uploads one of the four permitted Content-Type values with a size no greater than 5 MiB | The attachment is uploaded | The API returns `201`, records its size and Content-Type, and the S3-backed content can be downloaded byte-for-byte. |
| CR-002-AC-002 | An authenticated user uploads a file of exactly 5 MiB with a permitted Content-Type | The upload is submitted | The upload is accepted. |
| CR-002-AC-003 | An authenticated user uploads a file of 5 MiB + 1 byte | The upload is submitted | The API returns `400` and does not add attachment metadata or an S3 object. |
| CR-002-AC-004 | An authenticated user uploads a file whose Content-Type is not in the permitted set | The upload is submitted | The API returns `400` and does not add attachment metadata or an S3 object. |
| CR-002-AC-005 | Existing authentication, task ownership, attachment download/delete, and S3-unavailable behaviors run | Those operations are exercised | Their established behavior remains unchanged; existing E2E `TC-018`–`TC-032` and backend tests continue to pass except that attachment fixtures must use an allowed type. |
| CR-002-AC-006 | An attachment already exists before CR-002 | It is listed, downloaded, or deleted | This change does not migrate or rewrite its metadata/object. Enforcement on existing attachments is an open decision; this acceptance criterion records the non-migration behavior of this implementation, not a final policy for old attachments. |

## Traceability and impact

- Related requirements:
  - Changed `REQ-005`: change the new-upload per-file maximum and accepted Content-Type set.
  - Unchanged `REQ-002`: attachment access remains scoped to the authenticated task owner.
  - Unchanged `REQ-001`, `REQ-003`–`REQ-004`, and `REQ-006`–`REQ-010`: authentication, task/search/priority behavior, task input validation, event processing, environment, seed, stack, and task priority are outside the requested behavior change.
- Related functions:
  - Changed `FUNC-009`: update new-upload preconditions and validation; attachment download/delete remain unchanged.
  - Regression-only `FUNC-006`: task deletion continues to delete associated S3 objects and metadata as before.
  - Unchanged `FUNC-001`–`FUNC-005`, `FUNC-007`–`FUNC-008`, and `FUNC-010`–`FUNC-011`.
- Affected interfaces and data:
  - Changed `POST /api/tasks/{taskId}/attachments`: reject files above 5 MiB and values outside the permitted Content-Type set with `400`.
  - Unchanged `GET`/`DELETE /api/tasks/{taskId}/attachments/{attachmentId}/content`, task CRUD/list/search/priority APIs, and SQS message contract.
  - Attachment response schema: documents the new-upload maximum as `5242880` bytes and the permitted Content-Type set; the response shape stays unchanged so pre-existing records remain representable.
  - Existing DynamoDB attachment metadata shape and S3 object key/content layout are unchanged.
- Quality viewpoints:
  - `QV-002`: verify exact API response and persistence behavior for allowed/boundary/invalid inputs.
  - `QV-008`: verify accepted Content-Type metadata and S3 upload/download interoperability.
  - `QV-012`: verify invalid type and size are rejected with a clear UI/API error.
  - `QV-022`: verify rejected uploads do not mutate attachment metadata or create S3 objects.
  - `QV-029`: keep the requirement/specification/test/evidence chain analyzable.
  - `QV-031`: make boundary and rejection outcomes reproducible and observable.
- Affected specifications:
  - [requirements-v1.0.md](./requirements-v1.0.md): revise `REQ-005` and change record.
  - [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md): revise `FUNC-009` and record CR-002 history.
  - [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml): update upload description and attachment schema constraints/history.
  - [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md): update S3 upload validation flow/history.
  - [database-design-v1.0.md](../architecture/database-design-v1.0.md): document that attachment metadata shape is unchanged and old records are not rewritten in this change.
  - Overall architecture responsibilities do not change; the existing Browser → Backend → S3 flow remains.
- Regression areas:
  - E2E `TC-025` is directly affected: its valid upload fixture must use an allowed Content-Type and its oversized case must exercise 5 MiB + 1.
  - E2E `TC-018`–`TC-024`, `TC-026`, and priority E2E `TC-032` are unrelated behavior and must remain passing.
  - Backend attachment lifecycle (`TC-013`/`TC-014`), S3 outage (`TC-015`), and owner authorization (`TC-008`) must remain passing with valid MIME fixtures.
- Verification areas: backend API/integration tests for each accepted media type, exact 5 MiB and 5 MiB + 1 boundary, invalid media types with no S3/metadata side effect; Playwright attachment workflow; full existing backend and E2E suites; CI.

## Open questions and constraints

| Question / constraint | Impact if unresolved | Decision / owner |
| --- | --- | --- |
| Are already-stored attachments larger than 5 MiB or with other Content-Type values grandfathered for download, deletion, and task deletion, or should they be migrated/rejected? | Could require a data migration and/or change existing read/delete behavior. This implementation leaves existing records and those operations untouched; that is an interim compatibility boundary, not a complete policy. | ❓ Undecided; requester/reviewer |
| Is validation limited to the multipart part's declared Content-Type, or must the backend inspect file signatures/content as well? | Signature inspection changes accepted/rejected files, processing cost, and security claims. Tests in this change verify the declared Content-Type only and do not claim content-signature validation. | ❓ Undecided; requester/reviewer |
| Should media-type comparison accept case variation or parameters such as `text/plain; charset=utf-8`? | Affects validation normalization and compatibility of upload clients. The initial test set uses the four canonical values exactly. | ❓ Undecided; requester/reviewer |
| Must the browser validate type/size before upload, or is backend rejection sufficient? | Affects client-side behavior only; backend validation is authoritative in either case. | 🔍 Review needed; UX implementation will provide matching client feedback, while API enforcement remains authoritative. |
