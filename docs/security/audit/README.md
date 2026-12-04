# Kinlore security audit (baseline, 2026-12-04)

This folder holds the baseline security audit of the Kinlore server at commit 0901aa71166e08056ec11beed8f84a4149eed40c (branch security/comprehensive-api-audit, from main).

This is sensitive internal material. Do not publish it, and do not copy it into public issues or pull requests.

## Overview

- Scope: the kinlore-api Laravel API, the web timeline routes and the React client as far as it talks to the server, the Docker and host-install deployment files, and the CI workflows. The mobile app was read only to judge client impact.
- Result: 31 findings. 3 confirmed (2 medium, 1 low), 4 need validation, 24 hardening. No critical or high confirmed vulnerability. 98 suspicions were tested and rejected.
- Main themes: rate limits that trust forwarded addresses, missing resource limits on uploads and request bodies, and signed links that keep working after a member is removed.

## Methodology

1. Architecture first. The coordinator mapped the stack (Laravel 13, FrankenPHP with Octane, Sanctum, session guard for the web timeline, PostgreSQL, Redis, SeaweedFS) and the 66 routes before any finding work.
2. Five parallel workstreams, each read-only:
   - A: authentication and identity.
   - B: authorization, data exposure, input validation, database, endpoint inventory.
   - C: files, media, signed links, exports, jobs, resource use.
   - D: browser side and HTTP layer.
   - E: infrastructure, deployment, secrets, supply chain, logging.
3. Source-to-sink tracing. Each candidate was followed from the request to the code that acts on it, including vendor source at the installed version.
4. Try to disprove. Each workstream tried to disprove its own candidates with code reading and throw-away PHPUnit tests (outside the repo, not committed). Disproved candidates are listed in COVERAGE.md.
5. Independent verification. A separate checker re-read the code for the eight main findings (SEC-001 to SEC-008). Its corrections are applied (for example SEC-007 moved to hardening; SEC-003 VA changed to N).
6. Scoring. Confirmed findings are scored with CVSS 4.0 using the Python `cvss` 3.6 library, checked against FIRST's reference vector. Needs-validation and hardening findings are not scored.

## Files

| File | Content |
|---|---|
| [FINDINGS.md](FINDINGS.md) | Primary tracker: summary, index, one record per finding, remediation roadmap |
| [findings.json](findings.json) | The same findings in machine-readable form |
| [findings.schema.json](findings.schema.json) | JSON Schema for findings.json (do not change) |
| [ENDPOINTS.md](ENDPOINTS.md) | Inventory of the 66 routes with the findings that affect each |
| [THREAT_MODEL.md](THREAT_MODEL.md) | Architecture, data flows, assets, threat actors and boundaries |
| [COVERAGE.md](COVERAGE.md) | Coverage by domain, OWASP and ASVS tables, rejected suspicions, blocked checks, gaps |
| [TEST_RESULTS.md](TEST_RESULTS.md) | Every test and scanner run, with commands and results |
| [REFERENCES.md](REFERENCES.md) | Installed versions, standards, vendor sources used |
| [AUDIT_PROGRESS.md](AUDIT_PROGRESS.md) | Checkpoints, outstanding work, next tasks |

## How to update a finding's status

Keep findings.json and FINDINGS.md the same. Validate findings.json against findings.schema.json after every change.

1. Change `status` and `updatedAt`.
2. Append one entry to `statusHistory` with `from`, `to`, `at`, `reason`, `commit` and `verificationEvidence`. Never edit or delete earlier entries.
3. Allowed statuses: OPEN, TRIAGED, IN_PROGRESS, BLOCKED, READY_FOR_VERIFICATION, RESOLVED, RISK_ACCEPTED, FALSE_POSITIVE, REOPENED.
4. Never set RESOLVED without verification evidence. Set `verification.status` to VERIFIED with `verifiedBy`, `verifiedAt` and `evidence` (for example the test that now passes and the commit), and fill `remediationCommit` and `resolutionNotes`. The acceptance criteria and regression tests of the finding must pass.
5. Only an authorized human can accept a risk. RISK_ACCEPTED needs `riskAcceptance` with `approvedBy`, `approvedAt`, `reason` and `reviewBy`. An agent must not fill it in.
6. FALSE_POSITIVE needs a reason with evidence in the status history entry.
7. If a resolved finding comes back, set REOPENED; do not create a new id. Never renumber ids.
8. Update the summary tables and the progress line in FINDINGS.md.
