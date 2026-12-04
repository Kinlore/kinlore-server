# Test and scanner results

Kinlore server at commit 0901aa7 (branch security/comprehensive-api-audit), audit date 2026-12-04. Sensitive internal material: do not publish.

All commands ran on the auditor's machine (Apple M3 Pro, macOS) with PHP 8.5 at `/opt/homebrew/opt/php@8.5/bin/php`. Where a note gives no exit code, this file says "not recorded by the auditor".

## 1. Repository test suite

| Command | Exit code | Result |
|---|---|---|
| `cd kinlore-api && php artisan test --compact` | Not recorded by the auditor | 303 passed, 1 skipped, 1573 assertions (about 8 s). Run by every workstream and by the coordinator. |
| `php artisan test --filter=RangeDownloadTest\|PlaybackTest\|ExportTest\|MediaIntegrityTest\|MediaProcessingTest\|HardeningTest\|MomentTest\|WebApiReadOnlyTest` (workstream C) | Not recorded by the auditor | 85 passed, 1 skipped, 453 assertions |

Important limit: Laravel skips the CSRF middleware (PreventRequestForgery) while the environment is `testing` (`runningUnitTests`). The repository tests therefore never check CSRF. Workstream D checked CSRF with env=production in a throw-away test (below).

## 2. Throw-away tests

These files live outside the repository in the session scratchpad (`/private/tmp/claude-501/s/761351169163/scratchpad/audit/`). They were not committed. They extend `Tests\TestCase` and use SQLite in memory with the repo's phpunit.xml. Run each with:

`cd kinlore-api && /opt/homebrew/opt/php@8.5/bin/php vendor/bin/phpunit <absolute path of the file>`

(vendor/bin/pest does not exist in this install.) All tests below pass; each test demonstrates the behaviour described, so "pass" means the behaviour was seen. Exit codes were not recorded by the auditors; the notes say "all pass" or "OK".

### Workstream A (authentication): A/AuthAuditTest.php, A/AuthAuditCost13Test.php

AuthAuditCost13Test.php holds the same tests with BCRYPT_ROUNDS 13, to model a CPU about 2 times slower.

| Test | What it demonstrated | Finding |
|---|---|---|
| test_web_login_timing_known_vs_unknown_email | Median of 8 failed tries. Cost 12: web known 208/218 ms, unknown 206/205 ms; API known 266/234 ms, unknown 208/231 ms (noise). Cost 13: web known 409 ms, unknown 207 ms; API known 410 ms, unknown 210 ms | SEC-002 |
| test_per_email_limit_locks_out_the_real_member | After 10 wrong tries from 10 addresses, the right password from a new address gets api=429 web=429 | SEC-018 |
| test_forwarded_for_from_a_private_address_bypasses_the_per_ip_login_limit | Source 192.168.1.50 with a new X-Forwarded-For per request: 422 x8, no 429. Control from 203.0.113.7: 422 x5, then 429 | SEC-004 |
| test_password_sent_as_list | POST /api/auth/login with the password as a JSON list: 500 | SEC-017 |
| test_member_cannot_revoke_another_members_token | Member A deleting member B's token id: 404, and B's token still works | Rejected suspicion |
| test_admin_set_password_ends_web_session_and_remember_cookie | Admin-set password ends the web session and the remember cookie (401 for both) | Rejected suspicion |
| test_bearer_cannot_reach_web_api_and_session_cannot_reach_api | Token on /web/api/v1/auth/me: 401. Web session on /api/auth/me, POST /api/v1/kids, GET /api/v1/members: 401 | Rejected suspicion |
| test_demoted_admin_token_loses_admin_routes_and_removed_member_token_dies | After the admin transfer the old admin gets 403 on GET /api/v1/members; a removed member's token gets 401 | Rejected suspicion |

### Workstream B (authorization, validation): B/AuditBProbeTest.php, B/AuditBInputProbeTest.php

| Test | What it demonstrated | Finding |
|---|---|---|
| test_p1_sync_push_ignores_protected_moment_fields | Sync push changes only `description`; user_id, kid_id, type, paths, video_status, edited_by, deleted_at stay | Rejected suspicion |
| test_p2_sync_push_create_rules | Family creating a kid gets `forbidden`; a photo row gets `invalid` | Rejected suspicion |
| test_p3_demoted_creator_keeps_kid_rights | Demoted member edits the admin's moment (200), renames the kid (200), deletes the kid (200); admin then sees 0 moments | SEC-008 |
| test_p4_interactions_on_hidden_moment | Deleted kid: show=403 like=201 comment=201 list=200 | SEC-021 |
| test_p5_package_routes | POST /resend/webhook without signature: 200 Webhook handled; /up 200; /sanctum/csrf-cookie 204 | SEC-012 |
| test_p6_upload_response_has_storage_paths | Upload response 201 with thumbnail_url and medium_url storage paths and exif_data | SEC-020 |
| test_p7_sync_push_list_size_is_unbounded | 5000 random ids in moments.deleted accepted, 200, 0.88 s on SQLite in memory | SEC-011 |
| test_p8_role_change_after_transfer_leaves_no_admin | Transfer, then a stale demote: admin count 0 (sequence simulated in order) | SEC-010 |
| test_i1_login_password_types | Login with an array password: 500 | SEC-017 |
| test_i2_register_password_length | Register with 86 characters: 201; login with the same first 72 characters and another tail: 200 | SEC-017 |
| test_i3_store_moment_exif_number | Story with numeric exif_date: 500, TypeError in MomentService::utc() | SEC-017 |

### Workstream C (files, jobs): C/AuditCTest.php and helper scripts

Command: `cd kinlore-api && /opt/homebrew/opt/php@8.5/bin/php vendor/bin/phpunit --configuration phpunit.xml <scratchpad>/C/AuditCTest.php`. Result: OK (4 tests).

| Test or script | What it demonstrated | Finding |
|---|---|---|
| test_c1_removed_ex_admin_keeps_a_working_export_link | Admin transfers the role, new admin removes the old admin, exports.user_id becomes null, the saved link answers 200 | SEC-001 |
| test_c1_contrast_family_without_download_is_blocked | A family owner with can_download=false gets 403 on the link | SEC-001 (control) |
| test_c2_family_member_deletes_partner_failed_video_through_upload | Direct DELETE: 403. Upload with the partner's device_asset_id: 201, partner's moment soft-deleted | SEC-003 |
| test_c3_client_extension_reaches_the_storage_path | JPEG named x.html stored as /original.html; mime_type image/jpeg; file route answers image/jpeg | SEC-023 |
| C/mimes.php | Lists the MIME types that pass `mimes:`: image/jpeg, image/png, image/gif, image/webp, image/heic, image/heif, video/*, application/mp4. SVG, HTML and text cannot pass | Rejected suspicion |
| C/mkbomb.py and C/decode.php (`php -d memory_limit=1G decode.php bomb12k.png`) | A 420 KB PNG of 12000 x 12000 pixels decoded with the same Intervention calls as storePreviews: process max RSS 1015 MB. Exit code not recorded by the auditor; the script printed `ok` | SEC-006 |

### Workstream D (browser, HTTP): D/AuditDTest.php, D/AuditDProxyTest.php

Result: 5 tests, all pass.

| Test | What it demonstrated | Finding |
|---|---|---|
| test_session_cookie_never_authenticates_api_and_bearer_never_authenticates_web_api | Real encrypted session cookie: /web/api/v1/auth/me 200, /api/auth/me and /api/v1/moments 401. Token: /api/auth/me 200, /web/api/v1/auth/me 401, /timeline redirects to /login | Rejected suspicion |
| test_csrf_is_enforced_outside_unit_test_mode | With env=production: POST /login, /logout, /setup without a token give 419; Sec-Fetch-Site cross-site gives 419; POST /logout with _method=GET gives 419 | Rejected suspicion |
| test_headers_on_pages_json_and_media | GET https://localhost/login: XFO=DENY HSTS=NULL; /timeline Cache-Control no-cache, private; file Cache-Control max-age=3600, private; nosniff on media; CSP string printed | SEC-009, SEC-026, SEC-027 |
| test_cookie_secure_follows_app_url_not_request_scheme | https request with an http APP_URL: XSRF-TOKEN, session and remember cookies secure=false. With secure=null: session secure=true, remember cookie secure=false | SEC-015 |
| test_forged_forwarded_for_from_the_gateway_moves_the_per_ip_login_limit | REMOTE_ADDR 172.18.0.1 with a new X-Forwarded-For: 422 x9, no 429. Without the header, 6 tries with 6 emails: 422 x5 then 429 | SEC-004 |

D also ran a forged `{"type":"email.bounced"}` to /resend/webhook (200) and an empty body (400) (SEC-012).

### Independent verification (coordinator's checker)

| Check | Result | Finding |
|---|---|---|
| One bcrypt check at cost 12 on the M3 Pro | 219 ms | SEC-002 |
| GD memory re-measured | RSS 1015 MB; PHP's own peak 17 MB, so GD memory is outside memory_limit with this build | SEC-006 |
| 14 extreme numeric inputs (1e999999999, 1E999999999, 1e+999999999, leading space, 1e1000, 1e9999999999999999999 and others) against numeric `between` rules | All failed validation in under 5 ms | SEC-007 |

## 3. Scanners

| Command | Exit code | Result |
|---|---|---|
| `composer audit --locked --format=json` (kinlore-api) | 4 (advisories found) | 6 advisories, 0 abandoned packages. stdout starts with a PHP deprecation line from the composer phar; the JSON after it parses. |
| `npm audit --json --package-lock-only` (kinlore-api) | 0 | 0 vulnerabilities |
| `npm audit --json --package-lock-only` (docs) | 1 | 3 findings, all dev-only (docs site build tool) |

### composer audit advisories and reachability

| Package (installed) | Advisory | Fixed in | Reachable? | Finding |
|---|---|---|---|---|
| laravel/framework v13.43.0 | PKSA-7567-ypy7-f3yn / CVE-2026-142610 / GHSA-c25c-x5r7-2v5m, severity high, numeric validation can exhaust resources via extreme exponent input; affected >=13.0.0,<13.44.1 | 13.44.1 | No reachable path found. 13.43.0 caps the exponent at +/-1000 in getSize(); 14 extreme inputs fail fast. Numeric rules exist only on member routes | SEC-007 |
| symfony/http-kernel v8.1.11 | PKSA-k1tg-4k6j-w4xf / CVE-2026-133743 (inline fragments with forwarded headers) | 8.1.12 | No: Laravel does not use FragmentHandler or InlineFragmentRenderer | SEC-007 |
| symfony/routing v8.1.11 | PKSA-pbtx-4qgh-mmkh / CVE-2026-133746 | 8.1.12 | No: Laravel uses its own UrlGenerator | SEC-007 |
| symfony/routing v8.1.11 | PKSA-2vy6-qchn-f13r / CVE-2026-133754 | 8.1.12 | No: same reason | SEC-007 |
| symfony/mailer v8.1.10 | PKSA-vqxj-j8fm-1q3k / CVE-2026-133751 (require_tls bypass) | 8.1.12 | No: the app sends no mail (MAIL_MAILER=log) | SEC-007 |
| symfony/mailer v8.1.10 | PKSA-9r8k-3vgs-8f3v / CVE-2026-133755 (STARTTLS reply injection) | 8.1.12 | No: same reason | SEC-007 |

### npm audit, docs (dev only)

| Package | Severity | Advisories | Note |
|---|---|---|---|
| esbuild 0.21.5 | moderate | GHSA-67mh-4wv8-2f99 (dev server answers any website), range <=0.24.2 | No fix in range |
| vite 5.4.21 | high | GHSA-4w7w-66w2-5vf9, GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm, GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22, GHSA-fx2h-pf6j-xcff; range <=6.4.3 | fixAvailable false (vitepress 1.6.4 pins vite 5) |
| vitepress 1.6.4 | moderate | via vite | |

Reachable only on a contributor machine that runs `npm run docs:dev`. The published docs are static HTML. Rejected as a finding (E-R3).

### Manual secret search

| Command | Exit code | Result |
|---|---|---|
| `git log --all --diff-filter=A --name-only` (173 commits) and `git log -p --all -G` for PEM headers, AKIA, ghp_, github_pat_, xox, re_ and generic KEY/SECRET/PASSWORD/TOKEN assignments | Not recorded by the auditor | No .env, key or credential file ever committed (only the two .env.example files). Hits are placeholders, CI-only values and old demo defaults. No real secret found. |

## 4. Tools not available

| Tool | Status |
|---|---|
| gitleaks, trufflehog | Not installed; not run. Replaced by the manual git-history search above. |
| semgrep | Not installed; not run. |
| trivy, grype | Not installed; not run. Debian package CVEs in the image are not checked. |
| osv-scanner | Not installed; not run. |
| CodeQL | Not run. |
| OWASP ZAP | Not run (no live stack). |

## 5. Runtime tests not possible

| Test | Why not | Finding |
|---|---|---|
| Live Docker/FrankenPHP stack | Not allowed to start the stack in this audit | SEC-004, SEC-005, SEC-029 |
| Source address of IPv6 clients through the Docker relay, Docker Desktop, rootless Docker | Needs a real host | SEC-004 |
| Slow-body test (20 connections at 1 byte per second) and 500 MB JSON body | Load tests and real servers out of scope | SEC-005 |
| Real ffmpeg on hostile files (nested HLS or references in AVI, MKV, MOV) | Hostile input not allowed | SEC-013 |
| Timing over a real network | No network tests | SEC-002 |
| PostgreSQL concurrency | Tests run on SQLite | SEC-010, SEC-022 |
