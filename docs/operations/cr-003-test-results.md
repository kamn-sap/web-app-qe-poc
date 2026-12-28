# Test execution results

- Result ID: `TR-007`
- Execution date: 2026-12-29
- Change request / PR: `CR-003` / [#7](https://github.com/kamn-sap/web-app-qe-poc/pull/7)
- Environment and versions: isolated Docker Compose project `web-app-qe-poc-cr003`; AWS Emulator and DynamoDB Local; backend Node.js 26 / Vitest 3.2.4; Playwright 1.56.1
- Tested implementation commit: `b88129062117e5625b4fa66befe17659a93ae151`
- Test design: [TD-007](../test-design/cr-003-test-design.md)
- Change analysis: [CR-003](../requirements/change-analysis-cr-003.md)

## Test cases

| Test ID (`TC-*`) | Status (pass / fail / not run) | Actual result | Evidence |
| --- | --- | --- | --- |
| `TC-040` | pass | Main queue visibility timeout is 10 seconds, redrive target is `task-created-events-dlq`, max receive count is 3, and DLQ retention is 1,209,600 seconds. | `backend/test/worker.test.ts` |
| `TC-041` | pass | First failure exposed `retrying` through storage and API; second receive succeeded, persisted one event ID, exposed `processed`, and acknowledged. | Backend Vitest output |
| `TC-042` | pass | Three failed receives were observed; status became `dlq`; AWS Emulator moved the message to the DLQ and the message was not acknowledged by the worker. | Backend Vitest output |
| `TC-043` | pass | Redelivery of the same event was acknowledged without duplicating `processedEventIds` or regressing `processed`. | Backend Vitest output |
| `TC-044` | pass | Playwright observed the real-queue task event reach `processed`; all 12 E2E cases passed. | Playwright output and session-local artifacts |
| `TC-045` | pass | Full backend suite: 22 tests passed. Full E2E suite: 12 tests passed, including existing regression cases. | Backend Vitest and Playwright output |

## Checks

| Exact command / check | Exit status | Outcome | Output / artifact |
| --- | --- | --- | --- |
| `docker compose -p web-app-qe-poc-cr003 -f compose.yaml -f /home/coco/.copilot/session-state/1ec0698e-1523-4423-8ec7-4febeeedee73/cr003-compose.override.yaml run --rm --build --no-deps backend sh -c 'npm run typecheck && npm test'` | 0 | Backend typecheck passed; 5 Vitest files and 22 tests passed. | Backend container output |
| `docker compose -p web-app-qe-poc-cr003 -f compose.yaml -f /home/coco/.copilot/session-state/1ec0698e-1523-4423-8ec7-4febeeedee73/cr003-compose.override.yaml run --rm --build --no-deps frontend npm run build` | 0 | TypeScript project build and Vite production build passed. | Frontend container output |
| `docker run --rm --network web-app-qe-poc-cr003_default -e E2E_BASE_URL=http://172.20.0.6:5173 -e SEED_USERNAME=demo -e SEED_PASSWORD=demo-password -e SEED_USER_ID=demo-user -e JWT_SECRET=local-development-only-secret-change-me -v /home/coco/.copilot/session-state/1ec0698e-1523-4423-8ec7-4febeeedee73/e2e-artifacts:/workspace/tests/e2e/artifacts web-app-qe-poc-cr003-e2e sh -c 'npm run typecheck && npm test'` | 0 | E2E TypeScript check passed; all 12 Playwright tests passed. | Playwright output; artifacts are session-local and not committed |
| `git diff --cached --check` | 0 | No whitespace errors before the implementation commit. | Git output |
| PR CI — [Test workflow](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52352290074), [Docs check](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52352289915) | 0 | Both checks passed on PR head `7186bf5`; Test workflow passed backend typecheck, frontend build, Compose validation, backend Vitest, API smoke, E2E typecheck, and Playwright E2E. | GitHub Actions logs |

## Failures, deviations, and unverified areas

- The first `TC-040` run failed because the assertion expected `maxReceiveCount` as a string while the AWS Emulator returned it as a number. The assertion was corrected to expect the observed numeric value `3`; the policy value and requirement were not changed. The test passed in the full backend rerun.
- An initial E2E runner attempt used `http://frontend:5173` and timed out with HTTP 403 because the Vite host check rejected that host header. The runner was changed to use the frontend's Compose IP; no application code was changed.
- The next E2E runner attempt stopped before collecting tests because the runner lacked required `SEED_USERNAME`, `SEED_PASSWORD`, `SEED_USER_ID`, and `JWT_SECRET` values. Supplying the isolated Compose development values allowed the full E2E suite to run and pass.
- These E2E startup failures were environment/runner configuration failures, not failing application assertions. They are retained here rather than omitted.
- PR CI passed on head `7186bf5`. A follow-up documentation-only commit records these links; the resulting latest-head check status is tracked on [PR #7](https://github.com/kamn-sap/web-app-qe-poc/pull/7). No human review or approval has occurred.
- Not covered: production AWS fidelity, manual DLQ replay, repair if writing `eventStatus=dlq` fails before redrive, task deletion before message processing, and send-accepted/response-lost recovery. These remain outside the approved CR-003 behavior or unresolved in [CR-003 analysis](../requirements/change-analysis-cr-003.md).
