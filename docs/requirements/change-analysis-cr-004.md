# Change request analysis

- Change ID: `CR-004`
- Request: Improve Japanese documentation, report discoverability, Mermaid rendering, test evidence, and QV coverage
- Requester: User
- Date: 2026-12-29
- Status: Draft
- Baseline: `main` at `6a34e1ab`
- Source request: User request in this session (no GitHub Issue supplied)
- Requirements: [requirements-v1.0.md](./requirements-v1.0.md)
- Functional specifications: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- Architecture / data / AWS: [architecture-v1.0.md](../architecture/architecture-v1.0.md), [database-design-v1.0.md](../architecture/database-design-v1.0.md), [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md)
- Operations evaluation: [operations-evaluation-v1.md](../operations/operations-evaluation-v1.md)
- Test design: [TD-008](../test-design/cr-004-test-design.md)

## Background and problem

The project instructions and skills are written in English while the project workflow and most artifacts are Japanese. Existing test designs and execution records are distributed across individual files, and their README files do not provide a complete chronological register. Mermaid openings in several documents have trailing spaces, and one diagram is nested and indented inside a list, which can prevent reliable rendering. E2E video is retained only on failure, API smoke output is not uploaded as an artifact, and `QV-004` performance efficiency and `QV-014` inclusivity are not covered by automated checks.

## Requested change

1. Translate `.github/copilot-instructions.md` and all project `.github/skills/*/SKILL.md` content to Japanese without changing meaning, frontmatter field names, IDs, paths, or code examples. Do not change `AGENTS.md`.
2. Add chronological artifact tables to `docs/test-design/README.md` and `docs/operations/README.md` with ID, title, related change request, creation date, status, and a file link. Register TD-001–TD-007, TR-001–TR-007, and `operations-evaluation-v1.md`.
3. Ensure every Mermaid diagram under `docs/` uses an unindented, exact ` ```mermaid ` fence with no trailing whitespace, and verify all diagrams are fenced.
4. Preserve failure-only E2E video as the default; `E2E_VIDEO=on` retains video for every test. In CI, upload all-test videos only when that mode is active and use short retention. Upload the API smoke log as an artifact instead of terminal recording.
5. Add and execute traceable API latency measurements for task listing and registration, report results, and propose response-time thresholds based on observations. Add Playwright axe checks to the login and task-list screens. Record the results in TR-008 and update the operations evaluation with remaining quality gaps.

## Acceptance criteria

| ID | Given / condition | When / action | Then / observable outcome |
| --- | --- | --- | --- |
| CR-004-AC-001 | The instructions and all project skill files exist | They are translated | All prose is Japanese; frontmatter `name`/`description`, IDs, paths, code examples, and meaning are preserved; `AGENTS.md` is unchanged. |
| CR-004-AC-002 | The test-design and operations artifacts exist | A reviewer opens either README | A chronological table lists all requested TD/TR files and the operations evaluation with ID, title, related CR, creation date, status, and a working relative link; the README explains how to add future rows. |
| CR-004-AC-003 | Markdown diagrams exist under `docs/` | Markdown is rendered by GitHub | Each diagram is a standalone, exact ` ```mermaid ` fenced block with no trailing whitespace or list indentation; no diagram source is left in an ordinary code block. |
| CR-004-AC-004 | E2E runs without a video-mode setting | Tests finish | Only failure videos are retained. |
| CR-004-AC-005 | E2E runs with `E2E_VIDEO=on` | Tests finish in local and CI execution | A video is retained for every test; CI uploads those videos as a dedicated artifact only in this mode, with retention no longer than 3 days. |
| CR-004-AC-006 | The CI API smoke step runs | The workflow completes | Its stdout/stderr is captured to an artifact log without masking a non-zero exit status. |
| CR-004-AC-007 | The Compose API is available | The performance check runs task listing and registration samples | It records latency distributions for both APIs and gives an evidence-based proposed threshold; no unapproved threshold is treated as an acceptance gate. |
| CR-004-AC-008 | Login and task-list screens are available | Playwright runs axe checks | Automated accessibility violations are reported for both screens; any detected violations are addressed or explicitly left for review, not suppressed. |
| CR-004-AC-009 | TD-008 test cases have been executed | Results are recorded | `TR-008` records commands, environment, outcomes, evidence, failures, and unrun checks; the operations evaluation lists remaining QV gaps. |
| CR-004-AC-010 | The change is ready for review | A pull request is prepared | The PR is in Japanese, follows the repository PR reporting format, reports all five workstreams in a status table, includes Mermaid, traceability, evidence, risks, open decisions, AI attribution, and review points; it remains unmerged for human approval. |

## Traceability and impact

- Related requirements:
  - `REQ-003` and `FUNC-003` are performance measurement targets for task listing.
  - `REQ-002`, `REQ-004`, and `FUNC-004` are performance measurement targets for task registration and its established input/owner behavior.
  - `REQ-001` and `FUNC-001` identify the login screen for accessibility inspection.
  - `REQ-003` and `FUNC-003` identify the task-list screen for accessibility inspection.
  - No new product requirement is assigned for documentation language, artifact retention, performance targets, or accessibility conformance.
- Related functions: `FUNC-001`, `FUNC-003`, and `FUNC-004` are verification targets only; their application behavior is not intended to change.
- Affected supporting documents: these instructions, skill files, test-design and operations indexes, Mermaid-bearing Markdown under `docs/`, E2E Playwright configuration, CI workflow, API performance script, `TD-008`, `TR-008`, and the operations evaluation.
- Unchanged application contracts: `REQ-001`–`REQ-010`, `FUNC-001`–`FUNC-011`, API request/response behavior, stored data, AWS integration, and application architecture.
- Applicable quality viewpoints:
  - `QV-004` (Time behaviour): measure task list and registration response times.
  - `QV-014` (Inclusivity): run automated accessibility checks on login and task-list screens.
  - `QV-029` (Analysability): make historical artifacts and traceability easier to navigate.
  - `QV-031` (Testability): make video and smoke evidence reproducible and retrievable.
- Regression areas: unchanged E2E authentication/task workflows, API smoke success/failure propagation, Playwright typecheck, Compose CI execution, Markdown links, existing Mermaid diagrams, and preservation of historical report contents.

## Open questions and constraints

| Question / constraint | Impact if unresolved | Decision / owner |
| --- | --- | --- |
| What response-time targets and load profile are approved for the task-list and task-registration APIs? | `QV-004` does not define an approved pass/fail threshold or concurrency. This change measures a documented local/CI baseline and proposes thresholds; the proposal is not a product SLA or CI gate until a human approves it. | 🔍 Reviewer decision requested; no threshold is assumed. |
| Which accessibility standard, browser, assistive technologies, and user populations are formally in scope? | `QV-014` asks for defined accessibility requirements. axe findings are an automated baseline only and cannot establish conformance or replace manual/assistive-technology testing. | 🔍 Reviewer decision requested; no formal conformance claim is made. |
| The request supplied no GitHub Issue or separately approved change-request ID. | Traceability needs a local identifier for the analysis and test artifacts. | `CR-004` is used as this change's repository-local tracking ID; it does not assert an external Issue. |
| API smoke has no terminal interaction requiring a terminal recording. | Selecting asciinema would add tool and artifact complexity without improving evidence. | Use a plain CI stdout/stderr log artifact; it preserves the actual command output and exit status. |
