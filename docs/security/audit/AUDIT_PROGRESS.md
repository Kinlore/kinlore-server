# Audit progress

Kinlore server baseline security audit. Sensitive internal material: do not publish.

## Checkpoints

| Date | Checkpoint | Result |
|---|---|---|
| 2026-12-04 | Audit branch security/comprehensive-api-audit created from main at 0901aa7 (0901aa71166e08056ec11beed8f84a4149eed40c) | Done |
| 2026-12-04 | Five workstreams A to E (read-only; notes, throw-away tests in the session scratchpad) | Done. No repository file changed by the workstreams. |
| 2026-12-04 | Merge and decisions: candidates mapped to SEC-001 to SEC-031, classes, severities, CVSS, priorities, client impact | Done |
| 2026-12-04 | Independent verification of SEC-001 to SEC-008 by a separate checker | Done. Corrections applied (SEC-002 facts, SEC-003 vector, SEC-007 to hardening, SEC-008 scope). |
| 2026-12-04 | Audit documents written in docs/security/audit/ | Done. findings.json validates against findings.schema.json. |

## What is complete

- Static review of the repository in scope: all 66 routes, controllers, requests, policies, models, migrations, middleware, config, deployment files and CI workflows.
- Full test suite run: 303 passed, 1 skipped.
- Throw-away tests for each reproduced behaviour (TEST_RESULTS.md).
- composer audit and npm audit; manual git-history secret search.
- 31 findings recorded with remediation, acceptance criteria and regression tests.

## Outstanding work

These checks were blocked in this audit. Each needs a live stack or extra access.

1. SEC-004, Docker source address. On a real Linux Docker host run `docker compose up` with the base docker-compose.yml. Send requests (a) from a LAN device, (b) from the internet through a router port forward, (c) over IPv6, and repeat on (d) Docker Desktop and rootless Docker. Log `$_SERVER['REMOTE_ADDR']` for each. Also check whether `0.0.0.0:port` listens on IPv6 with the installed Docker version. If any internet case shows a private address, score SEC-004 with AV:N.
2. SEC-005, body size and timeouts. On a local Docker instance (not a real server): (a) open 20 connections that send a POST with `Content-Length: 500000000` at 1 byte per second, then check whether `/api/health` stops answering; (b) send one 500 MB valid JSON array and measure the container's memory. Also find whether max_input_time counts wall time.
3. SEC-006, GD build. Run `php -i` in the FrankenPHP image to see whether GD is bundled. Then upload a 20000 x 20000 PNG on a local instance and watch memory, the media table and the upload lock.
4. SEC-013, ffmpeg. In an isolated environment, run ffprobe and ffmpeg 7.1.5 (Debian trixie) on a test file with an http:// reference and see whether it fetches.
5. SEC-002, network timing. Measure sign-in time for known and unknown emails over a network to a slow host (for example a Raspberry Pi).
6. SEC-010 and SEC-022, concurrency. Run the race sequences against PostgreSQL.
7. Scanners. Run gitleaks, semgrep, trivy (on the built image) and ZAP (on a staging stack) when available.

## Next tasks for a remediation agent (priority order)

1. SEC-004 with SEC-018 (P1): after the live check, change the TRUSTED_PROXIES default and add one limiter key helper (IPv6 /64). Write the release note for owners behind a LAN proxy.
2. SEC-001 (P2) with SEC-024 (P4): fail closed on the export link; 404 for HLS links of a deleted kid.
3. SEC-005 with SEC-011 (P2, P3): body limits in both Caddyfiles and nginx.conf, header timeout, sync push row limit. Check the largest kinlore-mobile push first.
4. SEC-006 (P2): pixel limit before decoding.
5. SEC-008 (P2): ask the owner for the product decision; then option A (docs) or option B (server plus three mobile files in one release).
6. SEC-002, SEC-003 (P3): one credential check with a configured-cost dummy hash; scope failed-video replacement to the same user.
7. SEC-007 with SEC-012 (P3): composer update of laravel/framework and symfony/*; remove resend/resend-laravel.
8. SEC-009 with SEC-015 (P3): HSTS on HTTPS; Secure cookie default when KINLORE_DOMAIN is set.
9. SEC-010, SEC-013, SEC-014, SEC-016 (P3).
10. SEC-017 to SEC-031 (P4), grouped by the shared root causes in the FINDINGS.md roadmap.

Follow the status rules in README.md for every change. Never mark a finding RESOLVED without verification evidence.
