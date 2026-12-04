# Coverage

Kinlore server at commit 0901aa7 (branch security/comprehensive-api-audit), audit date 2026-12-04. Built from the Coverage tables of workstreams A (authentication), B (authorization, inventory, validation, database), C (files, jobs, resources), D (browser and HTTP) and E (infrastructure, dependencies, logging). Sensitive internal material: do not publish.

Status values: PENDING, IN_REVIEW, VERIFIED_PASS, VERIFIED_FAIL, PARTIALLY_VERIFIED, BLOCKED, NOT_APPLICABLE. VERIFIED_PASS is used only where a note gives evidence. VERIFIED_FAIL means at least one confirmed finding or reproduced hardening item in the domain.

## Counts

| Item | Count |
|---|---|
| Applications and packages reviewed | 1 server application (kinlore-api: Laravel API, Blade views, React web timeline in resources/web); deployment files (docker-compose.yml, kinlore-api/Dockerfile, kinlore-api/docker/, deploy/docker/, deploy/bare-metal/); 2 CI workflows; 3 lockfiles scanned (kinlore-api/composer.lock, kinlore-api/package-lock.json, docs/package-lock.json). kinlore-mobile read only for client impact. |
| Endpoints discovered | 66 |
| Endpoints reviewed | 66 |
| Privileged (admin-only) endpoints reviewed | 10 of 10 (R-13, R-14, R-15, R-17, R-19, R-20, R-21, R-29, R-30, R-31) |
| Signed-link endpoints reviewed | 3 of 3 (R-16, R-41, R-42) |
| Findings | 31 (3 confirmed, 4 needs validation, 24 hardening) |
| Rejected suspicions | 98 |

## Coverage by security domain

The section numbers follow section 7 of the audit prompt. The prompt's exact headings were not in the inputs given to the document writer, so the domain names below are descriptive.

| Section | Domain | Static status | Runtime status | Evidence | Related findings |
|---|---|---|---|---|---|
| 7.1 | Architecture and attack surface (endpoint inventory, docs comparison) | VERIFIED_PASS | VERIFIED_PASS | 66 routes from route:list mapped to handlers, policies and tests (B-endpoints.md); OpenApiRoutesTest passes; 3 package and framework routes explained | SEC-012 |
| 7.2 | Authentication (setup, invitations, registration, sign-in, passwords, enumeration) | VERIFIED_FAIL | PARTIALLY_VERIFIED | A Coverage rows: setup token, lock, hash_equals; invitation claim under lock; API login dummy hash; web login timing measured in-process only | SEC-002, SEC-017, SEC-018, SEC-019, SEC-031 |
| 7.3 | Session and token management (Sanctum tokens, web session, remember cookie, revocation, Octane state) | VERIFIED_PASS | VERIFIED_PASS | Tokens sha256 with hash_equals; 90-day idle rule; revocation on password change and removal reproduced (A tests); guard separation reproduced (A and D tests); Octane flushes auth and session state | SEC-015, SEC-024 |
| 7.4 | Object-level authorization | VERIFIED_FAIL | VERIFIED_FAIL | Session revoke scoped (reproduced 404); comment delete author or admin; failed-video replacement deletes others' moments (reproduced); interactions on hidden moments (reproduced) | SEC-003, SEC-021 |
| 7.5 | Function-level authorization and roles | PARTIALLY_VERIFIED | PARTIALLY_VERIFIED | `can:admin` on all admin routes with tests; demoted admin gets 403 (reproduced); export link after removal fails open (reproduced); creator rule after demotion needs a product decision | SEC-001, SEC-008, SEC-010 |
| 7.6 | Multi-tenancy and tenant isolation | NOT_APPLICABLE | NOT_APPLICABLE | One family per server; grep for tenant, stripe, payment, billing, subscription, cashier finds nothing (B Coverage item 7) | None |
| 7.7 | Input validation and mass assignment | VERIFIED_FAIL | VERIFIED_FAIL | `#[Fillable]` on all 9 models; validated() only; unknown permission keys dropped; type confusion gives 500 (reproduced); sync push lists unbounded (reproduced) | SEC-011, SEC-017 |
| 7.8 | Injection (SQL, command, header) | VERIFIED_PASS | PARTIALLY_VERIFIED | 4 raw SQL fragments, all constant with bound values; no dynamic columns; heif-dec, ffprobe, ffmpeg use argument arrays and constant filters; Content-Disposition built by HeaderUtils | None |
| 7.9 | File upload and media handling | VERIFIED_FAIL | PARTIALLY_VERIFIED | mimes: uses finfo; only passive images and videos pass; nosniff; no traversal through {type} or {filename}; client extension in storage key (reproduced); GD memory measured in a local script only | SEC-006, SEC-020, SEC-023 |
| 7.10 | SSRF and outbound requests | PARTIALLY_VERIFIED | BLOCKED | No HTTP client in app code; S3 endpoint from env only; ffmpeg without protocol whitelist not tested on hostile files | SEC-013 |
| 7.11 | Business logic and race conditions | PARTIALLY_VERIFIED | PARTIALLY_VERIFIED | Setup and invitation claims under cache lock and row lock; double like blocked by a partial unique index; admin-transfer race simulated in order on SQLite only | SEC-010, SEC-022 |
| 7.12 | Rate limiting and resource consumption | VERIFIED_FAIL | PARTIALLY_VERIFIED | Named limiters separate; limits fail closed when the cache fails; forwarded-address bypass reproduced in-process; body size, slow body and Docker source address not tested live | SEC-004, SEC-005, SEC-011, SEC-018, SEC-025 |
| 7.13 | CSRF, CORS and cross-site requests | VERIFIED_PASS | VERIFIED_PASS | CSRF enforced outside unit-test mode (D test: 419 without token and for cross-site); `_method=GET` ignored; CORS without credentials and not on /web/api | None |
| 7.14 | XSS and output encoding | VERIFIED_PASS | PARTIALLY_VERIFIED | No `{!! !!}` in 9 views; Js::from with hex flags; no dangerouslySetInnerHTML, innerHTML, eval or postMessage in resources/web; WebAuthTest covers the family name | SEC-027 |
| 7.15 | Transport security, security headers and cookies | VERIFIED_FAIL | VERIFIED_FAIL | No HSTS (D test); Secure flag follows APP_URL (D test); X-Frame-Options DENY, nosniff, Referrer-Policy present; cache headers after sign-out | SEC-009, SEC-015, SEC-026, SEC-027 |
| 7.16 | Error handling and information disclosure | VERIFIED_FAIL | VERIFIED_FAIL | APP_DEBUG false in deployments; display_errors Off; public routes show no version or family data; upload response shows storage paths (reproduced) | SEC-017, SEC-020 |
| 7.17 | Logging and monitoring | VERIFIED_FAIL | PENDING | All Log:: calls read (about 45); no security events; exception messages with bindings; log rotation configured | SEC-016, SEC-028 |
| 7.18 | Secrets management and cryptography | PARTIALLY_VERIFIED | PARTIALLY_VERIFIED | Required secrets use `:?` in compose; APP_KEY never committed; git history searched manually (173 commits); invitation tokens in clear; SETUP_TOKEN length | SEC-019, SEC-031 |
| 7.19 | Dependencies and supply chain | VERIFIED_FAIL | VERIFIED_FAIL | composer audit exit 4 (6 advisories, none reachable); npm audit kinlore-api 0; docs 3 dev-only; images by tag; actions by tag; git npm dependency | SEC-007, SEC-012, SEC-030 |
| 7.20 | Infrastructure, containers and deployment | PARTIALLY_VERIFIED | BLOCKED | Compose, Dockerfile, entrypoint, Caddyfiles, nginx.conf, systemd units and backup script read; no live stack | SEC-004, SEC-014, SEC-029 |
| 7.21 | CI/CD | VERIFIED_PASS | NOT_APPLICABLE | pull_request only, no event fields in run:, no secrets; tests.yml has no permissions block (part of SEC-030) | SEC-030 |
| 7.22 | Payments and outbound webhooks | NOT_APPLICABLE | NOT_APPLICABLE | No payment code or SDK; no outbound webhook delivery. Inbound package webhook route recorded as SEC-012 | SEC-012 |
| 7.23 | Data protection and privacy (EXIF, exports, backups) | PARTIALLY_VERIFIED | PARTIALLY_VERIFIED | Previews re-encoded without EXIF; originals keep GPS and need `download`; export admin-only; backup script umask 077; export link after removal | SEC-001, SEC-024 |

## Static coverage and runtime coverage

Static coverage: every route, controller, FormRequest, policy, model, migration, middleware, config file, deployment file and CI workflow in scope was read by at least one workstream. Vendor source was read where behaviour depended on the framework (see REFERENCES.md).

Runtime coverage: the full test suite ran (303 passed, 1 skipped). Throw-away PHPUnit tests ran in-process against SQLite in memory for the behaviours listed in TEST_RESULTS.md. composer audit and npm audit ran. A local PHP script measured GD memory. No live Docker or FrankenPHP stack, no PostgreSQL, no network test and no ffmpeg run on hostile files.

## OWASP API Security Top 10 2023

| Id | Risk | Status | Evidence | Findings |
|---|---|---|---|---|
| API1:2023 | Broken Object Level Authorization | VERIFIED_FAIL | Session revoke and comment delete scoped (reproduced); two object checks fail | SEC-003, SEC-021 |
| API2:2023 | Broken Authentication | VERIFIED_FAIL | Token storage, guard separation and revocation pass; timing, limits and token storage issues | SEC-002, SEC-004, SEC-017, SEC-018, SEC-019, SEC-024 |
| API3:2023 | Broken Object Property Level Authorization | VERIFIED_FAIL | No password hash, remember token or fingerprints in payloads; sync push ignores protected fields (reproduced); upload response leaks storage paths | SEC-020 |
| API4:2023 | Unrestricted Resource Consumption | VERIFIED_FAIL | Pagination capped; sync lists unbounded; body size; image dimensions; quota | SEC-005, SEC-006, SEC-011, SEC-025 |
| API5:2023 | Broken Function Level Authorization | VERIFIED_FAIL | Admin gate on all admin routes; export link fails open; creator rule; admin race | SEC-001, SEC-008, SEC-010 |
| API6:2023 | Unrestricted Access to Sensitive Business Flows | PARTIALLY_VERIFIED | Invitation single use and setup single admin under locks; no other sensitive flow (no payments) | None |
| API7:2023 | Server Side Request Forgery | PARTIALLY_VERIFIED | No app HTTP client; ffmpeg protocol whitelist missing; runtime test blocked | SEC-013 |
| API8:2023 | Security Misconfiguration | VERIFIED_FAIL | CORS, debug and static files pass; headers, proxies, containers, database role | SEC-004, SEC-007, SEC-009, SEC-012, SEC-014, SEC-015, SEC-017, SEC-022, SEC-023, SEC-026, SEC-027, SEC-029, SEC-031 |
| API9:2023 | Improper Inventory Management | VERIFIED_FAIL | 66 routes inventoried; docs match except /resend/webhook, /up, /sanctum/csrf-cookie | SEC-012 |
| API10:2023 | Unsafe Consumption of APIs | NOT_APPLICABLE | The server consumes no third-party API; the only outbound connection is the S3 SDK to the internal SeaweedFS endpoint from env | None |

## OWASP ASVS 4.0.3 (partial mapping)

This is not an ASVS certification. The table maps only the chapters where the notes give evidence. No chapter was checked requirement by requirement.

| Chapter | Status | What was checked | Findings |
|---|---|---|---|
| V2 Authentication | PARTIALLY_VERIFIED | Password hashing (bcrypt cost 12), minimum length 8, anti-automation (V2.2.1), setup and invitation tokens | SEC-002, SEC-004, SEC-017, SEC-018, SEC-019, SEC-031 |
| V3 Session Management | PARTIALLY_VERIFIED | Session regeneration on login, logout, remember cookie, cookie attributes (V3.4.1), back button after logout (V3.3.1) | SEC-015, SEC-024, SEC-026 |
| V4 Access Control | PARTIALLY_VERIFIED | Admin gate, policies, fail-secure (V4.1.5), IDOR (V4.2.1) | SEC-001, SEC-003, SEC-008, SEC-010, SEC-021 |
| V5 Validation, Sanitization and Encoding | PARTIALLY_VERIFIED | FormRequests, typed input (V5.1.4), SQL parameterization, output escaping | SEC-017 |
| V7 Error Handling and Logging | PARTIALLY_VERIFIED | Security event logging (V7.1.3, V7.2.1, V7.2.2), log injection (V7.3.1), debug off | SEC-016, SEC-028 |
| V8 Data Protection | PARTIALLY_VERIFIED | Anti-caching headers (V8.2.1), payload contents, EXIF in previews | SEC-020, SEC-026 |
| V9 Communication | PARTIALLY_VERIFIED | HTTPS redirect in shipped web server setups; HSTS absent; plain HTTP default on 0.0.0.0 | SEC-009, SEC-029 |
| V12 Files and Resources | PARTIALLY_VERIFIED | Content-based type check, storage outside web root, filename metadata (V12.3.1), quota (V12.1.3), outbound allow list (V12.6.1) | SEC-006, SEC-013, SEC-023, SEC-025 |
| V13 API and Web Service | PARTIALLY_VERIFIED | Route inventory, authentication on every /api/v1 route, CORS, method restrictions on /web/api | SEC-011, SEC-012 |
| V14 Configuration | PARTIALLY_VERIFIED | Components up to date (V14.2.1), CSP (V14.4.3), HSTS (V14.4.5), build pipeline | SEC-007, SEC-009, SEC-027, SEC-030 |

## Not applicable

| Area | Evidence |
|---|---|
| Multi-tenancy and tenant isolation | One family per server. grep -i for tenant, stripe, payment, billing, subscription, cashier in app, routes, config, database and composer.json finds nothing (B Coverage item 7). Policies treat all members as one family (KidPolicy.php:11, MomentPolicy.php:11). |
| Payments and Stripe | No payment code or SDK (same grep). |
| JWT, OAuth, OIDC and MFA flows | Sanctum opaque tokens only (vendor/laravel/sanctum/src/HasApiTokens.php). MFA does not exist; this is recorded as a design note, not a finding. |
| Express and Node server specifics | The server is PHP (Laravel 13.43.0, FrankenPHP). Node is used only to build the web timeline and the docs. |
| PostgreSQL row-level security | Not used. |
| GraphQL, WebSockets and SSE | None in routes or code. |
| Outbound webhook delivery | None. The app has no HTTP client (C Coverage: outbound requests). |
| Password reset and email verification flows | Do not exist by design: the admin sets passwords; operators use `kinlore:reset-password`. The app sends no mail (MAIL_MAILER=log). |

## Rejected suspicions

Each line is a suspicion that a workstream tried to prove and disproved. They have no SEC id. Prefix = workstream.

- A: Member revokes another member's token via DELETE /api/auth/sessions/{tokenId}: scoped by `$user->tokens()` (AuthService.php:268-271); reproduced 404 and the other token keeps working.
- A: Web session can write through /api: sanctum.guard = [] (config/sanctum.php), Guard::__invoke skips session guards; reproduced 401 on /api/auth/me, POST /api/v1/kids, GET /api/v1/members.
- A: Sanctum token reaches /web/api: routes use `auth:web` only (bootstrap/app.php `then:`); reproduced 401.
- A: Old web session or remember cookie survives an admin-set password: AuthenticateSession checks the session and recaller password HMAC; reproduced 401 for both.
- A: Removed member keeps access: tokens deleted and user deleted (MemberController.php:103-104); reproduced 401.
- A: Demoted admin keeps admin rights: Gate reads the role per request; reproduced 403.
- A: Session fixation on web login or setup: session()->regenerate() plus SessionGuard::login migrate(true).
- A: Named limiters share a counter: keys are prefixed with the limiter name (ThrottleRequests.php:134).
- A: Invitation used twice in parallel: Cache lock + transaction + SELECT ... FOR UPDATE on the pending row; PostgreSQL re-checks the WHERE clause on the locked row after the first commit; users.email unique as last guard. Static.
- A: Two first admins in parallel: same Cache lock, User::exists() inside the lock and transaction (AuthService.php:78-81); test WebSetupTest::test_create_first_admin_refuses_inside_the_lock_when_a_user_exists.
- A: Invitation / setup token guessing: 48 and 40 random characters from Str::random (random_bytes).
- A: Rate limits fail open when the cache is down: the limiter uses the default store; a store error raises an exception (500), so it fails closed.
- A: Octane identity bleed between requests: FlushAuthenticationState and FlushSessionState run on every request.
- A: Open redirect through `redirect()->intended()`: the intended URL is set by the server from the current request URL in the same browser; an attacker cannot set it in the victim's session.
- A: Tokens without an absolute lifetime: documented choice (AppServiceProvider.php:52 comment, security.md:10); a member sees and revokes devices via /api/auth/sessions.
- A: Member cannot end their own web sessions or change their own password: documented product choice (security.md:34; only kinlore:end-web-sessions and the admin can do it). No attacker path beyond the trusted admin.
- A: Seeded admin password stays in the container environment: readable only with Docker or root access on the host, which already gives full access.
- A: bcrypt truncates passwords after 72 bytes: no realistic attack (the first 72 bytes must match).
- A: Email case confusion between accounts: every write and lookup lowercases the email (LoginRequest, RegisterRequest, SetupRequest, StoreInvitationRequest, WebLoginRequest, UserSeeder, ResetPassword, EndWebSessions).
- B: SQL injection: the 4 raw fragments are constant with bound values (Moment.php:160, LookbackController.php:54-55, MomentService.php:729,733).
- B: Dynamic sort or column from input: none; `orderByDate` direction is set by code only (callers pass 'asc'/'desc').
- B: Mass assignment through PUT /kids: `$kid->update($request->validated())` with 4 keys only (UpdateKidRequest rules).
- B: Mass assignment of unknown permission keys in PATCH /members and POST /invitations: dropped by validated() (Factory.php:74, Validator.php:679-689).
- B: Sync push writes protected moment fields: probe P1, row unchanged except `description` (user_id, kid_id, type, paths, video_status, edited_by, deleted_at kept).
- B: Sync push creates a kid as family or a photo row: probe P2, `forbidden` and `invalid`.
- B: Sync push takes over another member's kid: InstanceAccessTest::test_sync_push_cannot_take_over_another_users_kid.
- B: Sync pull leaks file paths or fingerprints: formatMomentForSync (SyncService.php:376-407) has neither.
- B: Session revoke IDOR: scoped by `$user->tokens()` (AuthService.php:286).
- B: Comment delete IDOR: author or admin only (InteractionService.php:65).
- B: Invitation used twice in parallel: cache lock + lockForUpdate (AuthService.php:147,189); InstanceAccessTest::test_admin_invites_and_invitation_works_once.
- B: Two first admins in parallel: lock + exists inside transaction (AuthService.php:78-80); WebSetupTest::test_setup_form_creates_exactly_one_admin.
- B: Double like: partial unique index + createOrFirst (InteractionService.php:19).
- B: Self-demotion or self-removal of the admin: 422 (MemberController.php:47, :87); MemberTest::test_admin_cannot_demote_or_remove_themself.
- B: Register picks its own role: role and permissions come only from the invitation (AuthService.php:150); invitations accept only partner/family (StoreInvitationRequest).
- B: Download permission bypass: original only through R-43/R-65 with `download`; medium, thumbnail, HLS documented as free (api.md section 1); export admin-only; sync has no files.
- B: Other members' emails: comments load `user:id,name` (InteractionService.php:75); moment payload has only uploader_name; member list admin-only.
- B: Web timeline writes: GET-only routes (routes/webapp.php), WebApiReadOnlyTest::test_every_web_api_route_is_get_or_head_only and ::test_a_browser_session_cannot_write.
- B: Cross-origin reads of the web API: `/web/api` not in CORS paths, `/api/*` CORS without credentials (config/cors.php), session cookie SameSite lax (config/session.php:205).
- B: Moment kid_id or type changed through PUT: not in UpdateMomentRequest rules, and MomentService.php:744-756 whitelists fields.
- B: Pagination abuse: per_page max 100, kid_ids max 100, pull limit max 2000 (IndexMomentRequest, PullSyncRequest).
- B: HLS filename traversal: regex `^[a-zA-Z0-9_-]+\.(m3u8|ts)$` (ServeMomentHlsFileRequest) and per-file signatures (FileStorageService.php:146-148).
- B: Location, camera, device_asset_id, original_filename in member payloads: all members see all moments by design (api.md section 1), and the web timeline uses the fields.
- B: Signed links not bound to a user (HLS 6 h, export 24 h): documented design (api.md sections 6, 8); export download re-checks the creator's `download` (ExportController.php:51).
- C: Stored XSS through an uploaded file: every MIME type that passes `mimes:` is a passive image or video (mimes.php output); the served Content-Type is that MIME or `image/jpeg`; `nosniff` is on (SecurityHeaders.php:22, Caddyfile:31).
- C: SVG or HTML upload: not in the allowed MIME map (validateMimes uses finfo, ValidatesAttributes.php:1783).
- C: PHP file upload leading to execution: PHP extensions are blocked (ValidatesAttributes.php:1822-1828), and media lives outside `public/` (filesystems.php:56, `storage/app/media`; Caddy root is `public`).
- C: Path traversal through `{type}`: route constraint and map lookup (routes/api.php:107, MomentService.php:790).
- C: Path traversal through `{filename}`: strict regex (ServeMomentHlsFileRequest.php:23).
- C: Header injection through `original_filename`: `HeaderUtils::makeDisposition` with a sanitised fallback (MomentController.php:184-187).
- C: HLS or `medium` bypassing the download permission: allowed on purpose (docs/reference/api.md:38); HLS is re-encoded to at most 720p and is not the original.
- C: One signed link giving other files or moments: the signature covers moment id, file name and expiry (FileStorageService.php:148).
- C: Signed link after moment deletion: soft-deleted moments fail route binding (404).
- C: Command injection in heif-dec, ffprobe or ffmpeg: argument arrays and constant filters (MomentService.php:245, 530, 611-619).
- C: ffmpeg top-level HLS or concat input: finfo must say video, which requires `ftyp`, RIFF/AVI or EBML magic at the start, so the file cannot also start with `#EXTM3U` or `ffconcat`.
- C: Zip-slip in the export: folder name sanitised and leading dots removed (BuildExportJob.php:181); other name parts are generated.
- C: CSV formula injection: the export has no CSV.
- C: Export race of two parallel POST requests: admin only, one serial default worker.
- C: Thread exhaustion through the 30-second upload lock: the lock is taken after the body arrives; waiting is at most 30 s and needs a token. A slow body is a cheaper attack (C-4).
- C: SSRF through app HTTP clients: none exist; S3 endpoint from env only.
- C: Redis exposure: not published, internal network (docker-compose.yml:190-205).
- C: Cache or lock key injection: keys use a UUID and MD5 only.
- C: Uploads to a soft-deleted kid: `Kid::findOrFail` in the controller excludes trashed rows (MomentController.php:67), so 404.
- C: MD5 collision to take over a victim's upload: needs the victim's future file in advance; impossible in practice.
- C: Export job killed by timeout stays `processing` for 6 hours: known, documented `shortcut` (ExportController.php:32); admin only.
- D: Session cookie on /api: disproved. sanctum.guard=[] (config/sanctum.php:43), no stateful API, and a test with a real cookie gives 401.
- D: Sanctum token on /web/api or /timeline: disproved. A SessionGuard only; test gives 401 and a redirect.
- D: CSRF bypass with `_method=GET` or `X-HTTP-Method-Override: GET`: Symfony ignores an override to GET or HEAD (Request.php:1287). Test gives 419.
- D: Login CSRF and logout CSRF: token plus same-origin check (PreventRequestForgery `hasValidOrigin`); a test outside test mode gives 419.
- D: `sanctum/csrf-cookie` harmful: it only sets XSRF-TOKEN and the session cookie, as every web page does. The XSRF cookie is not HttpOnly by design, but it is only a copy of the token in the page.
- D: GET routes that write state: none (Coverage row).
- D: Stored XSS via uploaded file served as HTML: mime type from finfo plus a `mimes:` image/video list (MomentService.php:74,136; StoreMomentRequest.php:54); nosniff.
- D: XSS via family name, child names, captions, comments or member names: Blade `{{ }}` and `Js::from` hex escaping; React text nodes; no raw HTML sink.
- D: Open redirect via `intended`: set only from the same request's full URL (Redirector::guest). No redirect parameter.
- D: Host-header poisoning of invite or setup links: built per request for the requester, never stored, mailed or cached (PublicUrl consumers listed in Coverage).
- D: CORS wildcard: no credentials, `/web/api` not covered, /api needs a Sanctum token.
- D: BREACH: no secret next to reflected attacker input; cross-site subresource requests carry no cookie (SameSite=Lax).
- D: Clickjacking: XFO DENY on all app responses.
- D: Referer leak of `?m=` or signed HLS URLs: no cross-origin resources or links in the web app.
- D: Session file contents leak the password hash: the session holds an HMAC (SessionGuard.php:656-662).
- D: Session fixation: session regenerated on login and setup (WebAuthController.php:35, SetupController.php:67).
- D: Remember token not rotated on sign-out: deliberate, so other browsers stay signed in (WebAuthController.php:43-45). A stolen copy needs D-1 or D-2 first. `kinlore:end-web-sessions` revokes all.
- D: Static file exposure (source maps, .env, hot file, storage link): none present or reachable (Coverage row).
- D: display_errors or stack traces: Laravel sets display_errors Off; APP_DEBUG false in deployments.
- D: Request smuggling nginx to FrankenPHP: no config evidence.
- D: Middleware skip with a trailing slash or a different case: middleware is per route; routes match case-sensitively.
- D: Cookie tossing because there is no `__Host-` prefix: login regenerates the session, so fixation fails. A tossed attacker session only signs the victim in as the attacker. That needs a sibling subdomain under attacker control. No concrete attack.
- E: Committed secrets: none in tree or history (Coverage). Local untracked .env files are gitignored and excluded from the image by .dockerignore.
- E: symfony/http-kernel, symfony/routing, symfony/mailer advisories: code paths unused (no fragments, Laravel's own URL generator, no mail sent). Still bump with E-2.
- E: docs npm advisories (vite 5, esbuild 0.21, vitepress): dev server only; production docs are static on GitHub Pages; no fix exists in vitepress 1.6.x.
- E: Rate limits fail open when Redis is down: rejected, ThrottleRequests has no catch, request fails with 500 (fails closed); api depends_on redis healthy.
- E: Host header poisoning of invitation/setup links with placeholder APP_URL: links are built in the admin's own request (InvitationController) or shown to the requester (SetupController); no email is sent to a third party. Default APP_URL http://localhost:28461 is a placeholder, so fallback is active, but no victim path.
- E: Empty APP_KEY: compose refuses to start (`:?`); bare metal fails closed.
- E: env() in UserSeeder breaks under config:cache: entrypoint deletes bootstrap/cache/config.php before seeding and caches after; bare-metal docs seed before config:cache. Failure mode is "skip seeding", not insecure.
- E: Postgres/Redis/SeaweedFS reachable from host or network: no `ports:`; only api published.
- E: Root `chown -R` in entrypoint as escalation: symlinks not followed; volumes are separate filesystems (no hardlink); bootstrap/cache hardlink trick needs prior code execution plus fs.protected_hardlinks=0 on the host. Not a realistic path.
- E: nginx X-Forwarded-For appending: correct with TRUSTED_PROXIES=127.0.0.1.
- E: CI untrusted input / secret exposure: no pull_request_target, no event fields in run:, no repository secrets used.
- E: Backup script exposure: umask 077, .env 600.

## Blocked verification

| Item | Why blocked | Needed | Findings |
|---|---|---|---|
| Source address seen by the API container for LAN, port-forwarded internet, IPv6, Docker Desktop and rootless clients | No live Docker stack allowed in this audit | A real Linux Docker host with `docker compose up`; log `$_SERVER['REMOTE_ADDR']` for a request over IPv6 and from outside | SEC-004 |
| Whether `0.0.0.0:port` also listens on IPv6 with the installed Docker version | Same | Same host | SEC-004 |
| FrankenPHP REMOTE_ADDR with Caddy trusted_proxies | No FrankenPHP Go source in the repo; no network lookups | Read FrankenPHP source or test on the stack | SEC-004 |
| Slow-body and large-JSON behaviour; whether max_input_time counts wall time | Load tests and real servers out of scope | Local Docker instance, steps in AUDIT_PROGRESS.md | SEC-005 |
| GD build in the Docker image (bundled or external) | No image inspection done | `php -i` in the image | SEC-006 |
| ffmpeg 7.1.5 (Debian trixie) with crafted nested-reference files | Hostile input not allowed | Isolated test environment | SEC-013, SEC-029 |
| Real network timing of sign-in | No network tests | Timing over a real network to a slow host | SEC-002 |
| PostgreSQL concurrency for locks and the admin race | Tests run on SQLite | PostgreSQL test run | SEC-010, SEC-022 |
| Caddy default read and header timeouts | Caddy version defaults not in the repo | Caddy documentation for v2.11.9 or a test | SEC-005 |
| Browser back/forward cache after sign-out | Not checked by hand | Manual browser test | SEC-026 |
| Debian package CVEs in the image; advisories for SeaweedFS 4.55, Postgres 18, Redis 8.10 | No image scanner installed; not looked up online | trivy or grype on the built image | SEC-030 |

## Explicit exclusions

- Load tests and denial-of-service tests against any server.
- Tests against real or production servers; network scans.
- Exploitation with hostile media files in ffmpeg.
- The mobile app beyond the files named in client impact, including how it renders user text.
- Docs pages other than docker.md and bare-metal.md for security advice (E Not checked).
- scripts/smoke-test.sh and scripts/test-bare-metal.sh beyond the secret grep.

## Gap analysis

- Runtime validation is the main gap. SEC-004 and SEC-005 decide the most important open risk (availability and brute force from the internet) and both need a live Docker host.
- Concurrency was only simulated on SQLite. A PostgreSQL run would settle SEC-010, SEC-022 and the register lock.
- No automated secret, SAST, container or DAST scanner ran. Running gitleaks, semgrep, trivy and ZAP on a staging copy would add independent coverage.
- The repository tests never check CSRF, because Laravel skips the CSRF middleware in the testing environment. A test with env=production (as workstream D did) would close this.
- No repo test covers a Sanctum token sent to /web/api, or a revoke with another member's token id (test gaps noted by workstreams B and D).
- ASVS coverage is partial; no chapter was checked requirement by requirement.
