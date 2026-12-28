# Test execution results

- Result ID: `TR-005`
- Execution date: 2026-12-28 (JST)
- Change request / PR: `CR-001` / [PR #5](https://github.com/kamn-sap/web-app-qe-poc/pull/5)
- Environment: Linux; Docker 29.6.0; Docker Compose 5.1.4; backend container Node.js v26.15.1; Playwright 1.56.1
- Commit tested: `ecdaef97bbd68cc0ec35f7e393e468dbf61481ad`
- Design: [TD-005](../test-design/cr-001-test-design.md)
- Change analysis: [CR-001](../requirements/change-analysis-cr-001.md)

| Test ID (`TC-*`) | Status (pass / fail / not run) | Actual result | Evidence link |
| --- | --- | --- | --- |
| `TC-027` | pass | Omitted priority returned and persisted as `medium`; `high`, `medium`, and `low` were returned and persisted unchanged. | Backend Vitest output; `backend/test/task-priority.test.ts` |
| `TC-028` | pass | All valid priorities updated successfully. Unsupported string, number, and `null` were rejected with `400`; the saved priority remained unchanged after each rejected update. | Backend Vitest output; `backend/test/task-priority.test.ts` |
| `TC-029` | pass | Legacy item without the attribute was returned/displayed and filtered as `medium`; a non-priority edit did not require a backfill. | Backend Vitest output; `backend/test/task-priority.test.ts` |
| `TC-030` | pass | Each single-priority filter returned the matching effective values; omitted priority returned all four fixtures; `search` plus `priority` applied AND semantics. Unknown and repeated priority query values returned `400`. | Backend Vitest output; `backend/test/task-priority.test.ts` |
| `TC-031` | pass | Unauthenticated filtered list returned `401`; an authenticated list contained the owner's matching task and excluded the other owner's task; direct access to the other task returned `404`. | Backend Vitest output; `backend/test/task-priority.test.ts` |
| `TC-032` | pass | Browser workflow verified default `medium`, selected values, priority edit/display, each filter, `all`, and preservation of text search while changing the priority filter. | Playwright JUnit/HTML report; `tests/e2e/artifacts/` |
| `TC-018`–`TC-026` | pass | All nine existing E2E regression cases passed, including CRUD, search, validation, owner authorization, attachments, and event polling. | Playwright JUnit/HTML report; `tests/e2e/artifacts/` |
| Existing backend regressions | pass | All existing backend validation, authentication, task API, attachment/SQS, dependency-failure, and owner-authorization tests passed. | Backend Vitest output |

## Checks

| Exact command / check | Exit status | Outcome | Output / artifact |
| --- | --- | --- | --- |
| `docker compose config --quiet` | 0 | pass | Compose configuration valid. |
| `docker compose build backend frontend` | 0 | pass | Backend and frontend images built from the change. |
| `docker compose up --build --detach` | 0 | pass | DynamoDB Local, AWS Emulator, initializer, backend, worker, and frontend started; health endpoints responded. |
| `docker compose run --rm --no-deps --entrypoint npm backend run typecheck` | 0 | pass | TypeScript check succeeded. |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | pass | TypeScript build and Vite production build succeeded. |
| `docker compose run --rm backend npm test` | 0 | pass | 4 files / 13 tests passed, including `TC-027`–`TC-031`; no skips. |
| `docker compose exec -T backend npm run smoke:api` | 0 | pass | Login, validation, task CRUD, search, processed event, S3 lifecycle, and logout passed. |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml build e2e` | 0 | pass | Playwright test image built. |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e npm run typecheck` | 0 | pass | E2E TypeScript check succeeded. |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e` | 0 | pass | 10/10 E2E cases passed (`TC-018`–`TC-026`, `TC-032`); no skips. |
| OpenAPI YAML parse and priority-contract assertions (`python3 -c 'import yaml; d=yaml.safe_load(open("docs/architecture/api-specification-v1.0.yaml")); assert d["info"]["version"] == "1.1.0"; assert "priority" in d["components"]["schemas"]["Task"]["required"]; assert d["paths"]["/api/tasks"]["get"]["parameters"][1]["name"] == "priority"; print("OpenAPI YAML syntax and priority contract checks passed")'`) | 0 | pass | YAML parsed and priority query/response contract assertions passed. |
| `git diff --cached --check` | 0 | pass | No whitespace errors before commit. |
| GitHub Actions `test` workflow | 0 | pass | Passed on PR head `9339031801aa7f18223fc0e066f79276439c111e` in [run 52285426111](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52285426111). |
| GitHub Actions `Markdown links` workflow | 0 | pass | Passed on PR head `9339031801aa7f18223fc0e066f79276439c111e` in [run 52285426043](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52285426043). |

## Failures, deviations, and unverified areas

- No test failed, was skipped, or had its expected result changed; no test-fix iterations were needed.
- The existing negative SQS dependency test emitted its expected `Task creation event enqueue failed` log while passing.
- Both required GitHub Actions checks passed on the PR code head. The follow-up commit only records these results; verify its PR checks before approval.
- Multi-select filtering and priority sorting were explicitly excluded by requester decision; they are not claimed as tested.
