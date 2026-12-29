# 変更分析

- Change ID: `CR-005`
- Request: GitHub Pages portal, project-status documentation, and uncovered quality-viewpoint assessment
- Requester: User
- Date: 2026-12-29
- Status: Draft — human review pending
- Baseline: `main` at `27b9c45`
- Requirements: [requirements-v1.0.md](./requirements-v1.0.md)
- API contract: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- Quality viewpoints: [quality-viewpoints.yaml](../quality-model/quality-viewpoints.yaml)
- Operations evaluation: [operations-evaluation-v1.md](../operations/operations-evaluation-v1.md)

## Background and problem

GitHub Pages has no Actions deployment workflow, and serving the repository as a website would expose the wrong presentation: dot-prefixed paths can be omitted by Jekyll, Markdown is not a project portal, and Mermaid source needs rendering. The README and plan still describe Phase 1 as future work even though the v1.0.0 baseline, three Phase 4 improvement cycles, and Phase 5 evaluation report now exist. The operations evaluation also identifies 25 quality subcharacteristics as uncovered, with `QV-004` and `QV-014` partially covered.

## Requested change

1. Deploy a hand-curated static HTML portal to GitHub Pages from GitHub Actions. Deploy only on pushes to `main`; run the same build checks on pull requests without deploying. Link repository artifacts to GitHub `blob/main` pages and render Mermaid diagrams with the open-source Mermaid CDN library.
2. Update the README and plan progress to match the repository and recorded reports. Preserve the plan as a v0.1 historical plan and show current progress separately.
3. Classify every currently uncovered QV except partial `QV-004` and `QV-014` as automatable, review/static, or PoC out of scope, with rationale. Implement and execute traceable checks where an approved contract makes the expected result testable; document procedures and honest results for the remaining review/static items.
4. Record test design and execution evidence, update the operations coverage assessment, and add new records to the test-design and operations indexes.

## Acceptance criteria

| ID | Given / condition | When / action | Then / observable outcome |
| --- | --- | --- | --- |
| CR-005-AC-001 | A pull request changes the site | The Pages workflow runs | The site artifact and link/Mermaid checks build successfully; no deployment job runs. |
| CR-005-AC-002 | A change is pushed to `main` | The Pages workflow runs | The same site build is uploaded and deployed through GitHub Pages with least-privilege Pages permissions. |
| CR-005-AC-003 | A visitor opens the Pages root | The portal loads | It presents the project purpose, Phase 0–5 status, docs artifacts, and the latest operations evaluation; repository documents link to `https://github.com/kamn-sap/web-app-qe-poc/blob/main/...`, not Pages Markdown URLs. Mermaid source blocks render through the Mermaid CDN. |
| CR-005-AC-004 | The site is checked locally | The documented local build and preview steps are followed | All portal file links resolve to existing repository files, the Mermaid script and block are present, and the page can be served locally without a generator dependency. |
| CR-005-AC-005 | The project status is read | README and plan are opened | The v1.0.0 baseline and completed Phase 4 / recorded Phase 5 evaluation are explicit; Phase 0–5 statuses and current Node.js, DynamoDB Local, AWS Emulator, Docker Compose, and Playwright test instructions match the repository. Historical v0.1 planning content remains identifiable. |
| CR-005-AC-006 | QV coverage is re-evaluated | Every currently uncovered QV except `QV-004` / `QV-014` is reviewed | Each is classified with rationale; automatable checks have `TD-009`, traceable `TC-*`, implementation, execution, and `TR-009`; review/static items have documented procedure and result; out-of-scope items have a reason. No new app contract is invented. |
| CR-005-AC-007 | CR-005 results are recorded | The evaluation and artifact indexes are updated | The coverage counts and `QV-025` / `QV-034` results reflect evidence, and TD/TR/checklist records are discoverable in the README indexes. |
| CR-005-AC-008 | The change is ready for review | A pull request is opened | It contains a Japanese plain-language summary, Mermaid, workstream completion table, traceability, test evidence, risks/open questions, review points, and AI attribution; it is not merged. |

## Traceability and impact

- Related approved requirements:
  - `REQ-001` and `FUNC-001`: test the documented login session-cookie contract and reject an unauthenticated/tampered session.
  - `REQ-007`: verify the documented Docker Compose build/configuration path.
  - The Pages workflow and project-documentation changes are repository tooling/documentation, not new application requirements.
- Applicable quality viewpoints: `QV-003`, `QV-005`–`QV-007`, `QV-009`–`QV-010`, `QV-013`, `QV-015`–`QV-016`, `QV-018`, `QV-023`–`QV-028`, `QV-030`, `QV-032`–`QV-039`; `QV-025` and `QV-034` receive new automated evidence. `QV-004` and `QV-014` remain partial and are not re-scoped by this change.
- Affected artifacts: site HTML and its checker, Pages workflow, README, plan, this analysis, `TD-009`, new coverage checklist and `TR-009`, the operations evaluation, and test-design/operations indexes.
- Application API and data behavior are unchanged. Existing v1.0 API requirements and architecture remain authoritative.
- Regression concerns: workflow event/permission conditions, GitHub blob links, Mermaid rendering, Compose build/config, login cookie flags and authentication failure contract, artifact-history links, and reported coverage counts.

## Open questions and constraints

| Question / constraint | Impact if unresolved | Decision / owner |
| --- | --- | --- |
| GitHub Pages deployment requires a successful `main` push workflow and repository Pages settings to permit Actions deployment. | The PR can verify the site artifact and workflow, but cannot prove the post-merge Pages URL is live. | Verify the deployment run and live URL after merge; repository administrator if settings need adjustment. |
| Mermaid rendering depends on the third-party CDN being reachable by the visitor. | Offline visitors or CDN outages will see source rather than a rendered diagram. | Accepted by the requested CDN approach; no vendored dependency is added. |
| Performance targets, resource/capacity limits, browser matrix, formal accessibility scope, audit requirements, and safety use cases remain unspecified in approved docs. | Those checks cannot have an approved pass/fail oracle. | Preserve as open review decisions; do not invent limits, policies, or product behavior. |
| A GitHub Issue was not supplied. | No external issue link can be attributed. | `CR-005` is a repository-local tracking ID only. |
