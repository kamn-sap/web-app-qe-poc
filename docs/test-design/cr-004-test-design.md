# Test design

- Design ID: `TD-008`
- Change request: `CR-004`
- Status: Draft — implementation and local execution recorded; human review pending
- Related requirements: `REQ-001`, `REQ-002`, `REQ-003`, `REQ-004`
- Related functions: `FUNC-001`, `FUNC-003`, `FUNC-004`
- Quality viewpoints: `QV-004`, `QV-014`, `QV-029`, `QV-031`
- Change analysis: [CR-004](../requirements/change-analysis-cr-004.md)
- Specifications: [requirements](../requirements/requirements-v1.0.md), [functional specifications](../specifications/functional-specifications-v1.0.md), [API](../architecture/api-specification-v1.0.yaml), [quality viewpoints](../quality-model/quality-viewpoints.yaml)

## Scope and strategy

- `QV-004` is applicable to the task-list and task-registration API measurements. The approved documents do not define a load profile or response-time target. The test records the request counts, environment, and latency distribution; a proposed threshold is derived from the observed measurements and remains advisory until reviewed.
- `QV-014` is applicable to automated accessibility inspection of the login and task-list screens. The axe WCAG 2.0/2.1 A/AA ruleset is a screening baseline, not a declaration of conformance. Keyboard-only, screen-reader, browser/OS matrix, and human usability checks remain outside this automated test.
- In scope: repeated authenticated `GET /api/tasks` and `POST /api/tasks` timings; axe checks on login and a populated task list; default and opt-in Playwright video behavior; API smoke log retention; completeness and links in artifact history tables; Mermaid fence formatting.
- Out of scope: changing product response-time SLAs, application APIs or stored data, formal WCAG conformance, load/capacity/resource testing, and production-browser or assistive-technology certification.
- Test layers:
  - Non-functional/API: isolated Compose environment, built-in Node fetch/performance clock, and bounded serial samples.
  - E2E: Playwright with `@axe-core/playwright` on the real application screens.
  - Configuration/static checks: Playwright config, CI artifact conditions/retention, smoke log exit propagation, README row completeness, relative links, and Mermaid fences.
- Test data and isolation: use the existing Compose test account; generated task titles carry a unique run marker; the performance script deletes only its created tasks in `finally`. Do not delete shared database data or volumes.
- Evidence: exact commands, tool versions, latency samples/percentiles and environment details, axe rule IDs/impact/node evidence, number of recorded videos, CI artifact name/retention/download result, API smoke log and exit status, and tested commit SHA in `TR-008`.

## Test conditions

| Condition | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Risk / rationale |
| --- | --- | --- | --- |
| Measure authenticated task-list response latency using repeatable serial samples and report a percentile distribution | `REQ-003`, `FUNC-003` | `QV-004`, `QV-031` | Provides an observed baseline without inventing an approved target or load profile. |
| Measure task-registration response latency and clean up created tasks | `REQ-002`, `REQ-004`, `REQ-006`, `FUNC-004` | `QV-004`, `QV-031` | Includes persistence and enqueue time in the actual API response; isolation prevents test-data leakage. |
| Automated axe inspection of login and populated task-list views | `REQ-001`, `REQ-003`, `FUNC-001`, `FUNC-003` | `QV-014`, `QV-031` | Detects automated accessibility findings on both requested major screens; it is not a complete conformance assessment. |
| Default and `E2E_VIDEO=on` Playwright video modes retain the correct videos | `REQ-007` | `QV-031` | Prevents changing normal video retention while enabling complete demo evidence. |
| CI uploads all-test video only in video mode, keeps it briefly, and retains API smoke output with failures visible | `REQ-007` | `QV-029`, `QV-031` | Makes artifacts retrievable while controlling video storage and preserving failed command status. |
| All history rows link to existing files, Mermaid blocks are exact standalone Mermaid fences, and translated instruction files retain protected elements | Not applicable (documentation/tooling only) | `QV-029`, `QV-031` | Prevents missing history, source-rendered diagrams, link regressions, and semantic drift. |

## Test cases

| Test ID | Design (`TD-*`) | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-046` | `TD-008` | `REQ-003` | `QV-004`, `QV-031` | Non-functional/API | High |
| `TC-047` | `TD-008` | `REQ-002`, `REQ-004`, `REQ-006` | `QV-004`, `QV-031` | Non-functional/API | High |
| `TC-048` | `TD-008` | `REQ-001`, `REQ-003` | `QV-014`, `QV-031` | E2E/Playwright | High |
| `TC-049` | `TD-008` | `REQ-007` | `QV-029`, `QV-031` | E2E/CI artifact | High |
| `TC-050` | `TD-008` | Not applicable | `QV-029`, `QV-031` | Static/documentation | High |

### `TC-046` — Task-list API response-time measurement

- Preconditions and data: Compose backend and DynamoDB Local are ready; seed credentials are available; use the documented serial sample count and warm-up policy.
- Steps:
  1. Authenticate once.
  2. Execute warm-up requests, then measure each `GET /api/tasks` request from send until response body is read.
  3. Calculate sample count, p50, p95, and maximum; preserve the environment and raw sample values.
- Expected result (derived from the requested measurement, not an unapproved performance SLA): Every request succeeds; results include reproducible latency statistics and form the evidence for an advisory proposed threshold. A request failure is a test failure, not a zero-latency result.
- Cleanup: No data is created.
- Evidence: Raw samples, summary, API response status, command, and environment.

### `TC-047` — Task-registration API response-time measurement

- Preconditions and data: Compose backend, DynamoDB Local, and SQS-compatible worker are ready; authenticated seed account; unique per-run marker.
- Steps:
  1. Execute warm-up registrations and remove their tasks.
  2. Measure repeated `POST /api/tasks` request/response durations with unique titles.
  3. Confirm each registration succeeds, calculate p50, p95, and maximum, and remove only the tasks created by this run in `finally`.
- Expected result (derived from the requested measurement, not an unapproved performance SLA): All requests return the specified successful creation response; output reports the measured API latency distribution and an advisory threshold proposal. A cleanup or request error is surfaced and recorded.
- Cleanup: Delete created tasks; do not touch unrelated tasks or volumes.
- Evidence: Raw samples, summary, create response statuses, cleanup outcomes, command, and environment.

### `TC-048` — Automated accessibility screening of login and task-list screens

- Preconditions and data: Playwright browser, authenticated seed account, axe integration, and unique task marker.
- Steps:
  1. Navigate to login and run axe using the documented WCAG 2.0/2.1 A/AA tags.
  2. Authenticate, create and verify one marked task, then run axe on the populated task-list screen.
  3. Assert that there are no unsuppressed violations; retain rule IDs and impact details if the assertion fails.
- Expected result: Both screens have zero unsuppressed axe violations for the configured automated ruleset. Any exclusions require a documented technical reason and reviewer visibility; no violation may be silently suppressed. This result is not a formal accessibility-conformance claim.
- Cleanup: Existing E2E fixture cleanup deletes only the marked task.
- Evidence: Playwright result and, on failure, axe violation rule IDs, impact, affected nodes, screenshot, and trace.

### `TC-049` — E2E video and CI evidence artifacts

- Preconditions and data: Playwright config with default and opt-in video modes; CI runs the E2E suite and API smoke command.
- Steps:
  1. Inspect the default config and run E2E without `E2E_VIDEO=on`; verify videos are retained only for failures.
  2. Run the entire E2E suite with `E2E_VIDEO=on`; verify that every test has retained video evidence (separate browser contexts may produce additional videos).
  3. In CI video mode, verify a dedicated video artifact is uploaded with retention at most 3 days and download at least one `.webm`.
  4. Verify the API smoke artifact contains stdout/stderr and the smoke step fails if the command exits non-zero.
- Expected result: Default remains `retain-on-failure`; opt-in mode uses `on`; all-test video upload occurs only in opt-in mode; a downloaded artifact contains playable `.webm` files; smoke logs are available without hiding command failure.
- Cleanup: No persistent test data; remove only downloaded verification copies from the session working directory after verification.
- Evidence: Playwright output directory video count, GitHub run/check URL, artifact name, retention, downloaded file listing, smoke log, and step exit status.

### `TC-050` — Documentation indexes, translation, and Mermaid fences

- Preconditions and data: Existing Markdown records, their Git creation dates, `AGENTS.md`, instructions, skills, and Mermaid-bearing documents under `docs/`.
- Steps:
  1. Compare instruction/skill changes to ensure `AGENTS.md` is unchanged and skill frontmatter, IDs, paths, and code examples remain intact.
  2. Verify all TD-001–TD-007, TR-001–TR-007, and operations-evaluation rows have the requested fields and working file links.
  3. Check every Mermaid source under `docs/` is enclosed in an exact, top-level ` ```mermaid ` fenced block with no trailing whitespace.
- Expected result: All listed files appear in their correct chronological register; all links resolve; prose is Japanese without changed meaning; no Mermaid diagram remains in a plain or indented code fence.
- Cleanup: None.
- Evidence: Static check output, Markdown link check, and diff review.

## Coverage and gaps

- Covered concerns: requested API latency measurements, evidence-based advisory target proposal, automated accessibility screening of login/list pages, video retention and retrieval, API smoke logs, historical report discoverability, translated guidance, and Mermaid fence structure.
- Not covered: concurrency/load/capacity/resource consumption; browser/OS matrix; keyboard-only and screen-reader testing; human usability assessment; color/zoom/manual testing beyond what axe detects; formal WCAG conformance; API performance targets before reviewer approval.
- Open questions: see [CR-004](../requirements/change-analysis-cr-004.md). Measurement percentiles are descriptive; no threshold becomes a merge gate until approved. The selected axe ruleset is a screening baseline only.
