# Test design

- Design ID: `TD-006`
- Change request: `CR-002`
- Status: Draft
- Baseline: `v1.0.0`
- Related requirements: `REQ-005` (unchanged ownership obligation in `REQ-002`)
- Related functions: `FUNC-009` (regression: `FUNC-006`)
- Quality viewpoints: `QV-002`, `QV-008`, `QV-012`, `QV-022`, `QV-029`, `QV-031`
- Change analysis: [CR-002](../requirements/change-analysis-cr-002.md)
- Specifications: [requirements](../requirements/requirements-v1.0.md), [functional specifications](../specifications/functional-specifications-v1.0.md), [API](../architecture/api-specification-v1.0.yaml), [AWS integration](../architecture/aws-integration-v1.0.md), [database design](../architecture/database-design-v1.0.md)

## Scope and strategy

- Quality viewpoint rationale:
  - `QV-002`: API tests compare status, attachment metadata, and persisted state with the requested size/type rules.
  - `QV-008`: an allowed type must be stored in S3 and downloaded with matching bytes and Content-Type.
  - `QV-012`: browser selection of an over-size or non-permitted file must give a clear error and not display it as uploaded.
  - `QV-022`: rejected inputs must not create metadata or S3 objects.
  - `QV-029`: the change's requirement, spec, test, and result links must make failure/impact analysis possible.
  - `QV-031`: tests must run repeatably in the documented Compose/test environment and report exact outcomes.
- In scope: new upload type allowlist, 5 MiB limit, exact boundary, non-permitted type rejection, no-side-effect checks, existing attachment lifecycle regression.
- Test layers:
  - Backend Vitest/API + real S3-compatible integration for the four allowed types, size boundary, rejected type, persistence, download, and no-side-effect behavior.
  - Playwright E2E for the user-visible attachment workflow, allowed type, over-limit rejection, and invalid-type feedback.
- Environment and isolation: existing Docker Compose backend, DynamoDB Local, and AWS Emulator. Create a uniquely named task per integration/E2E test, use unique attachment names, and delete each task in `finally`/test teardown. Do not delete shared volumes or unrelated fixtures.
- Evidence to collect: exact Vitest and Playwright output, API status/body and attachment metadata, S3/metadata absence after rejection, saved reports, and tested commit SHA in `TR-006`.

## Test conditions

| Condition | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Risk / rationale |
| --- | --- | --- | --- |
| Upload each canonical permitted Content-Type below the limit and download its bytes | `REQ-005` | `QV-002`, `QV-008`, `QV-022` | Ensures the allowlist does not reject supported types and S3 metadata/content stay aligned. |
| Upload a permitted type at exactly 5 MiB | `REQ-005` | `QV-002`, `QV-008` | Detects an off-by-one error at the inclusive upper bound. |
| Upload a permitted type at 5 MiB + 1 byte | `REQ-005` | `QV-002`, `QV-022` | Ensures oversized input is rejected before S3/metadata mutation. |
| Upload a disallowed Content-Type below the size limit | `REQ-005` | `QV-002`, `QV-022` | Ensures type validation is independently enforced and rejected files are not stored. |
| Upload permitted and invalid files from the browser | `REQ-005` | `QV-012`, `QV-002` | Confirms accessible user feedback and prevents UI from showing a failed upload as successful. |
| Existing attachment download/delete, owner checks, task deletion, and S3 outage | `REQ-002`, `REQ-005` | `QV-008`, `QV-019`, `QV-021`, `QV-022` | Protects current external-service, authorization, and lifecycle behavior. |
| Existing E2E `TC-018`–`TC-032` and backend suite | `REQ-001`–`REQ-010` | `QV-002`, `QV-029`, `QV-031` | Broad regression; only attachment fixtures and expected size boundary change. |

## Test cases

| Test ID | Design (`TD-*`) | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-033` | `TD-006` | `REQ-005` | `QV-002`, `QV-008`, `QV-022` | API/Vitest + S3 integration | High |
| `TC-034` | `TD-006` | `REQ-005` | `QV-002`, `QV-008` | API/Vitest + S3 integration | High |
| `TC-035` | `TD-006` | `REQ-005` | `QV-002`, `QV-022` | API/Vitest | High |
| `TC-036` | `TD-006` | `REQ-005` | `QV-002`, `QV-022` | API/Vitest | High |
| `TC-037` | `TD-006` | `REQ-005` | `QV-012`, `QV-002` | E2E/Playwright | High |
| `TC-038` | `TD-006` | `REQ-002`, `REQ-005` | `QV-008`, `QV-022` | API/Vitest | High |
| `TC-039` | `TD-006` | `REQ-001`–`REQ-010` | `QV-002`, `QV-029`, `QV-031` | Backend Vitest + E2E | High |

### `TC-033` — Upload all permitted Content-Type values

- Preconditions and data: Authenticated owner of a test task; separate small valid fixture per canonical Content-Type: `image/png`, `image/jpeg`, `application/pdf`, and `text/plain`.
- Steps:
  1. Upload each fixture with its corresponding canonical multipart Content-Type.
  2. Verify each response and task metadata.
  3. Download each attachment and compare bytes and response Content-Type.
- Expected result (derived from `CR-002-AC-001`): Each upload returns `201`; metadata reports the submitted permitted Content-Type and actual size; download returns the same bytes and Content-Type.
- Cleanup: Delete the task and its attachments.
- Evidence: API status/metadata and byte comparisons.
- Limitation: Tests check declared Content-Type. They do not prove that the bytes match the declared format; that policy remains open in CR-002.

### `TC-034` — Exact 5 MiB boundary

- Preconditions and data: Authenticated owner of a test task; a 5 * 1024 * 1024 byte fixture with permitted `text/plain` Content-Type.
- Steps:
  1. Upload the fixture.
  2. Verify response, metadata size, and download byte count.
- Expected result (derived from `CR-002-AC-002`): Upload returns `201`; reported size is exactly 5,242,880 bytes and downloaded content is identical.
- Cleanup: Delete the task and attachment.
- Evidence: Status, stored metadata size, downloaded byte count/hash.

### `TC-035` — Reject 5 MiB + 1 byte

- Preconditions and data: Authenticated owner of a test task; a 5 * 1024 * 1024 + 1 byte fixture with permitted `text/plain` Content-Type.
- Steps:
  1. Upload the fixture.
  2. Read the task metadata and verify no attachment was added.
- Expected result (derived from `CR-002-AC-003`): Upload returns `400` with a validation error; attachment metadata is unchanged and no object was uploaded to S3.
- Cleanup: Delete the task.
- Evidence: HTTP response, metadata before/after, S3 request spy or equivalent object absence check.

### `TC-036` — Reject non-permitted Content-Type

- Preconditions and data: Authenticated owner of a test task; small fixture with `application/octet-stream` (not in the allowlist).
- Steps:
  1. Submit the upload.
  2. Verify response and task metadata.
  3. Verify S3 `PutObject` was not called.
- Expected result (derived from `CR-002-AC-004`): Upload returns `400` with a validation error; metadata is unchanged and no object is uploaded.
- Cleanup: Delete the task.
- Evidence: HTTP response, metadata before/after, S3 request spy.

### `TC-037` — Browser attachment validation and upload

- Preconditions and data: Authenticated browser session and a unique task.
- Steps:
  1. Upload a small `text/plain` file and verify it appears in the task.
  2. Attempt a small `application/octet-stream` file and a file of 5 MiB + 1 byte.
  3. Verify rejected files do not appear in the attachment list and the UI presents an error.
- Expected result (derived from `CR-002-AC-001`, `AC-003`, and `AC-004`): The permitted file is uploaded; invalid type and oversize inputs are visibly rejected and not listed as successful uploads.
- Cleanup: Delete the task using the authenticated API.
- Evidence: Playwright assertions and failure artifacts.

### `TC-038` — Existing attachment lifecycle and dependency behavior

- Preconditions and data: Existing API/E2E setup with an owned task; allowed Content-Type fixture.
- Steps:
  1. Upload a permitted attachment to the task.
  2. Delete the task while the attachment still exists.
  3. Attempt to retrieve the object's key directly from S3.
- Expected result: Task deletion succeeds, the task returns `404`, and the corresponding S3 object no longer exists. Existing owner authorization and S3-unavailable behavior are verified by the existing `TC-008`, `TC-015`, and `TC-024`/`TC-025` regression cases.
- Cleanup: Delete the test task and any remaining objects.
- Evidence: Backend and browser results plus emulator responses.
- Scope note: Behavior of pre-existing over-5-MiB or non-permitted-type objects is intentionally not asserted until the open policy is decided.

### `TC-039` — Regression of TC-018 through TC-032

- Preconditions and data: Existing isolated Compose test environment.
- Steps:
  1. Run the entire backend Vitest suite.
  2. Run all Playwright E2E tests, including `TC-018`–`TC-032`.
- Expected result: No regression, deletion, skip, or expected-result rewrite is used to obtain a passing suite. `TC-025` is updated only to reflect CR-002's new upload contract; other cases retain their prior assertions.
- Cleanup: Existing per-test cleanup.
- Evidence: Exact commands, outcomes, and failures/fixes in `TR-006`.

## Coverage and gaps

- Covered concerns: each allowed Content-Type, 5 MiB inclusive boundary, one-byte overflow, disallowed type, rejected-upload side effects, browser feedback, S3 round-trip, and related lifecycle regression.
- Open questions from CR-002 remain unresolved by these tests: existing attachment grandfathering, actual file-signature inspection, and Content-Type normalization/parameters. The canonical Content-Type cases do not decide those policies.
- Failure/recovery: existing S3 outage case remains regression; no new S3 recovery guarantee is introduced.
- Not covered: malware scanning, format-specific decoding, and production S3 security behavior; none has an approved requirement in CR-002.
