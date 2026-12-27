# Phase 3 E2E test results

- Result ID: `TR-004`
- Execution date: 2026-12-27
- Change request / PR: `PHASE3-E2E-CI` / [#4](https://github.com/kamn-sap/web-app-qe-poc/pull/4)
- Test design: [TD-004](../test-design/phase3-e2e-test-design.md)
- Requirements / functions: `REQ-001`–`REQ-009`; `FUNC-001`–`FUNC-010`
- Quality viewpoints: `QV-001`, `QV-002`, `QV-008`, `QV-011`, `QV-012`, `QV-017`, `QV-021`, `QV-022`, `QV-029`, `QV-031`
- Locally verified E2E source commit: `a43e978f06e278a319376feb42a6af97ad42218a`
- Environment: Linux; Node.js `v26.15.0`; npm `12.2.3`; Docker Compose `2.40.3+ds1-0ubuntu1`; Playwright `1.56.1` (`mcr.microsoft.com/playwright:v1.56.1-noble`); existing AWS Emulator and DynamoDB Local Compose services.

## Test cases

| Test ID (`TC-*`) | Status | Actual result | Evidence |
| --- | --- | --- | --- |
| `TC-018` | passed | Seed credentials authenticated in the browser and showed the task list. | Playwright JUnit/HTML report |
| `TC-019` | passed | Invalid credentials showed an error and did not show the task list. | Playwright JUnit/HTML report |
| `TC-020` | passed | Logout returned to the login form; reloading did not restore authenticated access. | Playwright JUnit/HTML report |
| `TC-021` | passed | A uniquely marked task was created, edited, and deleted through the UI. | Playwright JUnit/HTML report |
| `TC-022` | passed | Title and description partial searches matched case-insensitively; unmatched data was absent. | Playwright JUnit/HTML report |
| `TC-023` | passed | Title lengths 1/120 were accepted; trimmed-empty/121 were rejected. Empty/2,000-code-point descriptions were accepted and 2,001 were rejected; invalid submissions were not persisted. | Playwright JUnit/HTML report |
| `TC-024` | passed | A distinct signed test principal did not see the owner's task; GET/PATCH/DELETE returned `404`, and the owner data remained unchanged. | Playwright JUnit/HTML report |
| `TC-025` | passed | Browser upload/download preserved bytes, deletion removed the attachment, and 10 MiB + 1 byte was rejected. | Playwright JUnit/HTML report |
| `TC-026` | passed | A newly created task's visible event status reached `processed` before the 30-second deadline. | Playwright JUnit/HTML report |

Final Playwright result: 9 tests passed, 0 failed, 0 skipped. The post-run owner-scoped API query found 0 tasks with the E2E run marker.

## Checks

Each listed command exited `0`.

| Exact command / check | Exit status | Outcome |
| --- | --- | --- |
| `npm --prefix tests/e2e run typecheck` | 0 | Playwright suite TypeScript check passed. |
| `docker compose build backend frontend` | 0 | Backend and frontend images built. |
| `docker compose run --rm --no-deps --entrypoint npm backend run typecheck` | 0 | Backend TypeScript check passed. |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | Frontend TypeScript and production build passed. |
| `docker compose config --quiet` | 0 | Base Compose configuration valid. |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml config --quiet` | 0 | E2E overlay configuration valid. |
| `docker compose up --build --detach` | 0 | Frontend, backend, worker, DynamoDB Local, and AWS Emulator started; emulator initialization completed. |
| `docker compose exec -T backend npm run seed` | 0 | Seed command completed. The reused local DynamoDB volume already contained the fixed seed task; no seed task was used by the E2E cases. |
| `docker compose run --rm backend npm test` | 0 | Vitest: 3 test files, 8 tests passed. |
| `docker compose exec -T backend npm run smoke:api` | 0 | Login, validation, CRUD, search, processed event, S3 upload/download/delete, and logout passed. |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml build e2e` | 0 | Pinned Playwright container built. |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e npm run typecheck` | 0 | TypeScript check passed in the Playwright container. |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e` | 0 | All 9 E2E cases passed in the Playwright container against the Compose frontend. |
| `git diff --check` | 0 | No whitespace errors. |

The first GitHub Actions run [52060757872](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52060757872) passed backend typecheck, frontend build, Compose validation, and Compose startup, but was cancelled after the fixed seed command produced no output beyond `tsx src/seed.ts` for over six minutes. The workflow no longer invokes this optional shared seed fixture: authentication uses Compose-provided credentials, and E2E tests create unique per-test data and remove it through the authenticated API. Backend Vitest and API smoke also create their own data.

The next run [52061886905](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52061886905) passed backend typecheck, frontend build, Compose validation/startup, and failure-artifact upload, but failed in Backend Vitest: 4 of 8 tests timed out at 40 seconds while making DynamoDB-dependent calls (`TC-009`, `TC-013/014`, `TC-015`, `TC-008`). The remaining 4 tests passed; API smoke, Playwright container build, E2E typecheck, and E2E were skipped. The separate Markdown links check [52061886916](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52061886916) passed.

The diagnostic run [52062581221](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52062581221) confirmed the cause: DynamoDB Local repeatedly logged SQLite error `[14] unable to open database file` for `./data/shared-local-instance.db`. The mounted `.local/dynamodb` directory is created on the hosted runner with ownership that does not allow the DynamoDB Local container user (`1000:1000`) to write. CI now creates the directory and assigns it to that container user before Compose startup.

The same exact local command, `docker compose run --rm backend npm test`, was rerun after the CI failure and passed all 8 tests (exit status 0). Failure collection now also includes DynamoDB Local and AWS Emulator logs.

The first all-green PR run [52063191021](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063191021) tested commit `643d1c9aabfd062d12ddb116dc57266be014f010` and passed all workflow steps: backend typecheck and Vitest (8/8), frontend build, Compose validation/startup, API smoke, Playwright container build/typecheck, and E2E (`TC-018`–`TC-026`, 9/9; 0 failures/skips). Artifact upload and Compose teardown also passed. Its downloadable `e2e-evidence-52063191021-1` artifact was verified and contains `junit.xml` and `html-report/index.html`. The separate Markdown links check [52063190966](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063190966) also passed.

After recording this execution result, PR-head run [52063667373](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063667373) tested commit `f400d3e2a21c352ef1fa2942be282821509ce5a7` and also passed every workflow step. Its downloadable `e2e-evidence-52063667373-1` artifact was verified and contains `junit.xml` and `html-report/index.html`; the accompanying Markdown links check [52063667332](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52063667332) passed.

## Failures, fixes, and unverified areas

- The first E2E image build failed because the overlay's relative build context resolved outside the repository (`/home/tests`). The overlay now uses the repository root as context and maps artifacts explicitly.
- The first runner request to `http://frontend:5173` received HTTP `403` from Vite's host validation. The runner now shares the frontend container's network namespace and connects to `http://localhost:5173`; application files were not changed.
- The first PR workflow run stalled in the optional `npm run seed` step for more than six minutes after starting `tsx src/seed.ts`; it was cancelled and did not reach Vitest, smoke, or E2E. The fixed seed task is not required for auth or test setup, so CI now relies on environment-provided credentials and per-test isolated task creation/cleanup rather than this shared fixture.
- The next PR workflow run failed 4 DynamoDB-dependent backend tests with 40-second timeouts, despite the same backend suite passing locally. The diagnostic run confirmed DynamoDB Local could not write its SQLite database because the mounted data directory ownership did not match the container user. CI now prepares the directory before startup; that failed run skipped API smoke and E2E.
- The subsequent successful PR run passed every workflow step and confirmed all nine E2E cases in CI.
- The initial parallel browser run overloaded the local Compose environment and failed 5 of 9 cases. Failed screenshots, video, Trace, and JUnit output were retained in the session evidence directory. The suite now uses one worker; later failures also exposed and fixed an edit-form locator that depended on a heading removed during edit, an asynchronous search response race, and a task locator collision for single-character titles.
- Boundary-case iterations exposed test-helper issues: an invalid whitespace title was passed through a helper that asserted successful creation, and a generated over-limit title was only 41 characters. The suite now has separate valid-submit and submit-only helpers and explicitly constructs a 121-character title. No application behavior or expected specification result was changed.
- An authorization assertion initially compared the whole API response including timestamps and attachment metadata. It now compares only the specified title/description values after the denied operations.
- The local database volume was reused and its pre-existing seed task had `eventStatus=failed`; it was not used as an E2E fixture. All E2E-created records used unique markers, successful-run cleanup was verified, and no database volume was removed.
- Not covered: independent second-account login/provisioning, performance, accessibility audit, browser matrix, production AWS/IAM security, retry/DLQ/idempotency, and partial-failure recovery. See open questions in TD-004.
