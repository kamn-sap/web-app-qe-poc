# AWS Emulator F009/F010 test results

- Result ID: `TR-003`
- Execution date: 2026-12-27
- Change request / PR: `AWS-EMULATOR-F009-F010` / [#3](https://github.com/kamn-sap/web-app-qe-poc/pull/3)
- Test design: [TD-003](../test-design/aws-emulator-f009-f010-test-design.md)
- Baseline execution record: [TR-002](./phase1-test-results.md) (historical; this report adds later F009/F010 results)
- Requirements / functions: `REQ-002`, `REQ-005`, `REQ-006`, `REQ-007`; `FUNC-004`, `FUNC-006`, `FUNC-009`, `FUNC-010`
- Tested source commit: [`f2b49f8a516929a0adf7cceaf9a83d1089874bd7`](https://github.com/kamn-sap/web-app-qe-poc/commit/f2b49f8a516929a0adf7cceaf9a83d1089874bd7)
- Environment: Linux; Docker Compose `2.40.3+ds1-0ubuntu1`; Node.js `v26.15.0`; AWS Emulator package `1.0.1405-1.x86_64` (upstream commit `b312b609ac38acca148809c90535b4408e5b9e99`); Vitest `3.2.4`; Vite `6.3.5`.

| Test ID (`TC-*`) | Status | Actual result | Evidence |
| --- | --- | --- | --- |
| `TC-012` | passed | Compose configuration was valid. Frontend, backend, worker, DynamoDB Local, and AWS Emulator started. The initializer created `task-attachments` and `task-created-events`; API integration tests and smoke subsequently used both resources successfully. Restart with `--force-recreate` completed initialization again. | Commands below; `docker compose ps`; backend/S3/SQS integration tests |
| `TC-013` | passed | A 10 MiB + 1 byte upload was rejected with `400`; two valid attachments were uploaded, read back byte-for-byte, and deleted. Metadata removal and post-delete `404` were verified by the Vitest integration test. The smoke also verified upload/download/delete against S3. | `docker compose run --rm backend npm test`; `docker compose exec backend npm run smoke:api` |
| `TC-014` | passed | A task-created message was processed by the worker and the API reported `processed` using bounded polling. | Vitest integration test and successful API smoke |
| `TC-015` | passed | With only `aws-emulator` stopped, the backend remained reachable. S3 upload returned `503`; no attachment metadata was added. | Stopped-emulator smoke command below; Vitest failure test |
| `TC-016` | passed | With `aws-emulator` stopped, task creation remained successful and event status reached `failed`; the smoke also verified the S3 `503` path. | Stopped-emulator smoke command below; missing-queue Vitest test |
| `TC-017` | passed | Backend typecheck, all 8 Vitest tests (3 files), frontend production build, and successful API smoke passed. No tests were skipped or removed. | Commands below |

## Checks

All commands below ran against tested source commit `f2b49f8a516929a0adf7cceaf9a83d1089874bd7`; each exited `0`.

| Exact command / check | Exit status | Outcome |
| --- | --- | --- |
| `docker compose config --quiet` | 0 | Compose configuration valid |
| `docker compose up --build -d` | 0 | Services built and started; AWS Emulator health check and resource initialization completed |
| `docker compose run --rm backend npm run typecheck` | 0 | TypeScript check passed |
| `docker compose run --rm backend npm test` | 0 | Vitest: 3 test files, 8 tests passed |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | TypeScript build and Vite production build passed |
| `docker compose exec backend npm run smoke:api` | 0 | Login, validation, task CRUD, search, `processed` event, S3 upload/download/delete, logout passed |
| `docker compose stop aws-emulator` | 0 | Emulator stopped; backend and DynamoDB remained running |
| `curl -fsS http://localhost:3000/api/health` | 0 | Backend health remained `200` / `{"status":"ok"}` |
| `docker compose exec backend env EXPECT_EMULATOR_UNAVAILABLE=1 npm run smoke:api` | 0 | Task event reached `failed`; attachment upload returned `503`; smoke passed |
| `docker compose up --build -d --force-recreate` | 0 | Services recovered; emulator health check and initialization completed with refreshed credentials/CA |
| `docker compose exec backend npm run smoke:api` | 0 | Successful S3/SQS smoke passed after recovery |
| `docker compose exec aws-emulator rpm -q aws-emulator` | 0 | `aws-emulator-1.0.1405-1.x86_64` |
| `git diff --check` | 0 | No whitespace errors before implementation commit |

## Failures, deviations, and unverified areas

- Early initialization attempt failed because the shared config wrapper required an SQS queue URL before the initializer had created the queue. The initializer now runs in a dedicated mode that creates the queue and writes its URL before backend/worker startup; subsequent Compose initialization and integration checks passed.
- An early worker run exposed a missing `SQSClient` import; the import was added and typecheck/Vitest passed afterward.
- The emulator certificate is issued for `localhost`/loopback, not the Compose service DNS name. A shared network-namespace approach also made the API unreachable when stopping the emulator. The final Compose network keeps the API independent; the existing AWS SDK endpoint injection is retained, the emulator CA is trusted, and TLS SNI is set to `localhost` without disabling certificate or hostname verification. The actual stopped-emulator check then passed.
- During stopped-emulator smoke, Node warned that the mounted CA file was absent because the emulator removes it on clean shutdown. That one-off smoke still verified the outage behavior and exited `0`; the full Compose recreation regenerated the CA and restored the successful smoke path.
- Image build emitted a non-fatal warning that Docker Buildx was unavailable. The RPM installation also emitted a non-fatal `NOKEY` warning. Image build, service startup, and tests completed successfully.
- Not run: browser E2E, performance/load, AWS IAM policy or security verification, and AWS-vs-emulator fidelity beyond exercised operations. AWS Emulator documentation excludes security testing; v1.0 does not define acceptance criteria for these checks.
- Open decisions remain: exact emulator release pinning (the official guide's `LTS/latest` is currently used), SQS retry/DLQ/idempotency/visibility-timeout policy, and recovery/compensation for S3/DynamoDB partial success. These are not claimed as verified.
