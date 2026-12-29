# Test design

- Design ID: `TD-009`
- Change request: `CR-005`
- Status: Draft — test design recorded before implementation; human review pending
- Related requirements: `REQ-001`, `REQ-007`
- Related functions: `FUNC-001`
- Quality viewpoints: `QV-025`, `QV-029`, `QV-031`, `QV-034`
- Change analysis: [CR-005](../requirements/change-analysis-cr-005.md)
- API contract: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- Quality viewpoints: [quality-viewpoints.yaml](../quality-model/quality-viewpoints.yaml)

## Scope and strategy

- In scope: session-cookie contract and rejection of a modified session token; Docker Compose configuration/buildability; Pages portal links and Mermaid initialization; README/plan status accuracy; the classification and review procedure for the 25 previously uncovered QVs other than partially covered `QV-004` and `QV-014`.
- Out of scope: changing application behavior, adding security headers or token claims absent from approved specifications, setting performance/resource/capacity thresholds, formal accessibility certification, and testing production deployment.
- Test layers:
  - API integration via the existing Vitest/Supertest setup for the specified login/session-cookie behavior.
  - Docker Compose configuration/build checks for the documented local application setup.
  - Static HTML/link checks for the Pages portal.
  - Evidence-based documentation review for status claims and QV classifications.
- Isolation/evidence: the auth checks use the existing test credentials and do not create data; Compose checks do not start or alter shared services; site checks validate local files and source rather than depend on the not-yet-deployed Pages URL. Record exact commands, outcomes, and unresolved scope in `TR-009`.

## Classification of previously uncovered QVs

The source set is the 25 rows marked uncovered in [operations-evaluation-v1.md](../operations/operations-evaluation-v1.md); partially covered `QV-004` and `QV-014` are deliberately excluded. The classifications below are design decisions about verification method, not claims of coverage.

| QV | Classification | Design rationale / evidence approach |
| --- | --- | --- |
| `QV-003` | Review / static | Review approved use cases and the task workflows; no user-approved efficiency criterion exists. Record the missing user-journey acceptance criteria. |
| `QV-005` | PoC out of scope | CPU, memory, and traffic limits/measurement environment are not approved. Do not invent resource thresholds. |
| `QV-006` | PoC out of scope | No approved data volume, request rate, concurrency, capacity target, or overload contract exists. |
| `QV-007` | PoC out of scope | No supported co-existence environment or interference criterion is specified. |
| `QV-009` | Review / static | Inspect screen purpose and primary-action labels; a first-time-user evaluation remains necessary for the user-level pass criterion. |
| `QV-010` | Review / static | Inspect documented workflows and available guidance; task completion by representative new users is not automatable from the current specification. |
| `QV-013` | Review / static | Inspect task-state feedback and workflow consistency; user-engagement acceptance criteria and participants are not defined. |
| `QV-015` | Review / static | Inspect existing help, validation, and error guidance; no approved user-question set or adequacy criterion exists. |
| `QV-016` | Review / static | Inspect labels, state, and next-action cues in the UI; no human assessment protocol is approved. |
| `QV-018` | PoC out of scope | Availability target, measurement window, and planned-maintenance policy are absent. |
| `QV-023` | PoC out of scope | No non-repudiation requirement, audit evidence format, or retention/integrity policy is approved. |
| `QV-024` | PoC out of scope | No accountability/audit requirements or actor-attribution/retention policy is approved. |
| `QV-025` | Automated API test | The approved API/architecture specifies an HttpOnly, SameSite=Strict session cookie and authenticated API behavior; verify flags and reject a modified cookie without imposing an undocumented token lifetime or algorithm. |
| `QV-026` | Review / static | Inspect the documented security boundary and record the missing threat model/approved attack scope; no penetration-test oracle or scope is approved. |
| `QV-027` | Review / static | Review the documented component boundaries and representative module responsibilities; no modularity metric is approved. |
| `QV-028` | Review / static | Review whether shared responsibilities have a documented reuse need; no second application or reuse acceptance target is defined. |
| `QV-030` | Review / static | Review the component map and change/test traceability; no change-effort threshold is approved. |
| `QV-032` | Review / static | Inspect the existing browser test configuration and record the absence of an approved browser/OS matrix. |
| `QV-033` | PoC out of scope | Scaling objectives, target load, and deployment architecture are not defined. |
| `QV-034` | Automated configuration/build check | `REQ-007` requires Docker Compose startup without host Node.js installation; validate Compose configuration and build the application images. Production installation/update/uninstallation remain outside this check. |
| `QV-035` | PoC out of scope | No replaceable alternative service or migration contract is approved; choosing one would invent a technology decision. |
| `QV-036` | PoC out of scope | No safety-related operational constraints or hazard context is identified for this task-management PoC. |
| `QV-037` | PoC out of scope | No human, asset, or environmental hazard/use case is identified for this PoC. |
| `QV-038` | PoC out of scope | No safety-critical state or approved safe-state behavior is defined. |
| `QV-039` | PoC out of scope | No hazard condition or required user warning is defined. |

Review/static procedures and observed results for the non-automated cases will be recorded in [QV coverage review checklist](../operations/qv-uncovered-review-checklist.md). Out-of-scope is not a pass; scope changes require an approved decision.

## Test conditions

| Condition | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Risk / rationale |
| --- | --- | --- | --- |
| A valid login returns the contractually specified session cookie flags and no response body | `REQ-001`, `FUNC-001` | `QV-025` | Test only documented cookie properties; leave token lifetime, `Secure` policy, and cryptographic details unspecified unless separately approved. |
| A modified session cookie cannot access an authenticated endpoint and returns the documented unauthorized error shape | `REQ-001`, `FUNC-001` | `QV-025` | Confirms the cookie is an authentication credential and a changed token is not accepted. |
| Compose configuration validates and backend/frontend images build | `REQ-007` | `QV-034` | Covers the documented local container setup, not a production installation lifecycle. |
| The portal's repository links point to existing local files on GitHub `blob/main` URLs, and its Mermaid code blocks are wired to Mermaid.js | N/A (repository tooling) | `QV-029`, `QV-031` | Avoids treating Markdown as a Pages route and permits local checks before Pages is deployed. |
| README/plan status and QV review records are consistent with existing repository evidence | N/A (documentation) | `QV-029`, `QV-031` | Prevents claims of human review, coverage, or deployment that have not been evidenced. |

## Test cases

| Test ID | Design (`TD-*`) | Requirement (`REQ-*`) | Quality viewpoint (`QV-*`) | Layer | Priority |
| --- | --- | --- | --- | --- | --- |
| `TC-051` | `TD-009` | `REQ-001`, `FUNC-001` | `QV-025` | API integration | High |
| `TC-052` | `TD-009` | `REQ-001`, `FUNC-001` | `QV-025` | API integration | High |
| `TC-053` | `TD-009` | `REQ-007` | `QV-034` | Docker Compose configuration/build | High |
| `TC-054` | `TD-009` | N/A (repository tooling) | `QV-029`, `QV-031` | Static | High |

### `TC-051` — Login session-cookie contract

- Preconditions and data: backend test environment and existing valid test credentials.
- Steps:
  1. POST valid credentials to `/api/auth/login`.
  2. Inspect the response status, body, and `Set-Cookie` header.
- Expected result (approved API/architecture contract): status `204`; no response body; cookie includes `HttpOnly` and `SameSite=Strict`.
- Cleanup: no persistent data.
- Evidence: response assertions and Vitest output.

### `TC-052` — Modified session token is rejected

- Preconditions and data: obtain a session cookie using valid test credentials; change one character of the cookie value.
- Steps:
  1. Send the modified cookie to `/api/auth/me`.
  2. Inspect status and JSON error shape against the OpenAPI `Unauthorized` response.
- Expected result (approved API contract): status `401`, response includes `error.code` and `error.message`, and no authenticated user is returned.
- Cleanup: no persistent data.
- Evidence: response assertions and Vitest output.

### `TC-053` — Docker Compose setup remains buildable

- Preconditions and data: Docker Engine and Compose are available.
- Steps:
  1. Run `docker compose config --quiet`.
  2. Build `backend` and `frontend` service images using the repository Compose file.
- Expected result (REQ-007): configuration validation and both image builds succeed; no host Node.js installation is required by the Compose definitions.
- Cleanup: leave images in the local cache; do not stop or alter unrelated containers.
- Evidence: exact command and exit status.

### `TC-054` — Pages portal links and Mermaid source

- Preconditions and data: repository checkout containing `site/index.html`.
- Steps:
  1. Run `python3 scripts/check-pages.py`.
  2. Confirm each repository link maps to an existing local file and uses the GitHub `blob/main` route.
  3. Confirm each Mermaid source code block is passed to Mermaid.js for rendering.
- Expected result: no missing local target or malformed repository URL; the Mermaid CDN script and render initialization are present.
- Cleanup: none.
- Evidence: exact checker output and exit status. Post-merge live Pages rendering is a separate manual verification.

## Coverage and gaps

- New automated coverage: `QV-025` through `TC-051`/`TC-052`; partial `QV-034` through `TC-053`.
- Portal/documentation checks: `TC-054`; these do not test application behavior.
- Review/static items: `QV-003`, `QV-009`, `QV-010`, `QV-013`, `QV-015`, `QV-016`, `QV-026`, `QV-027`, `QV-028`, `QV-030`, and `QV-032`.
- PoC out of scope: `QV-005`, `QV-006`, `QV-007`, `QV-018`, `QV-023`, `QV-024`, `QV-033`, `QV-035`, `QV-036`, `QV-037`, `QV-038`, and `QV-039`.
- Existing partial viewpoints `QV-004` and `QV-014` are unchanged. Manual assistive-technology testing, human usability studies, formal security assessment, performance/load/resource/capacity targets, availability objectives, and production install/update testing remain unverified.
- Open decisions: the existing report's missing thresholds, target environments, formal security/audit policy, and safety scope remain for human review; no pass criteria are inferred for them.
