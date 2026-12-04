# Kinlore security audit: findings tracker

This file is the primary tracker. It matches `findings.json` exactly. Sensitive internal material: do not publish.

| Field | Value |
|---|---|
| Repository | kinlore-server |
| Audit date | 2026-12-04 |
| Audit branch | security/comprehensive-api-audit |
| Original branch | main |
| Audited commit | 0901aa71166e08056ec11beed8f84a4149eed40c |
| Scope | The Kinlore server: the kinlore-api Laravel API, the web timeline routes and the React client as far as it talks to the server, the Docker and host-install deployment files, and the CI workflows. The mobile app (kinlore-mobile) only as a reference for client impact. |
| Completeness | Complete for static review of the repository; partial for runtime verification: no live Docker/FrankenPHP stack, no network tests. |
| Last updated | 2026-12-04 (baseline audit) |

## Overall assessment

The audit found no critical or high confirmed vulnerability. It confirmed three issues: two medium (SEC-001, SEC-002) and one low (SEC-003). Four findings need validation on a live stack or a product decision, and 24 are hardening items. The main risk themes are: rate limits that trust forwarded addresses from private networks (SEC-004, SEC-018); missing resource limits on uploads and request bodies (SEC-005, SEC-006, SEC-011, SEC-025); and revocation gaps after a member is removed, where signed links keep working (SEC-001, SEC-024). Authentication, session handling, object-level authorization, SQL handling and output escaping held up under targeted tests (see COVERAGE.md).

## Major limitations

- No live Docker/FrankenPHP stack was started. The source address that the container sees for IPv6, Docker Desktop and rootless Docker clients is unknown (SEC-004).
- No network tests: no slow-body test, no large-JSON test, no timing over a real network (SEC-002, SEC-005).
- ffmpeg was not run on hostile files; the GD build in the Docker image was not checked (SEC-006, SEC-013).
- No gitleaks, semgrep, trivy, osv-scanner, CodeQL or ZAP; they are not installed. A manual git-history secret search found nothing.
- Concurrency was simulated in order on SQLite, not on PostgreSQL (SEC-010, SEC-022).
- The mobile app was read only for the files named in client impact.

## Severity summary (confirmed vulnerabilities)

| Severity | Total | Open | In progress | Resolved |
|---|---|---|---|---|
| Critical | 0 | 0 | 0 | 0 |
| High | 0 | 0 | 0 | 0 |
| Medium | 2 | 2 | 0 | 0 |
| Low | 1 | 1 | 0 | 0 |
| Total confirmed | 3 | 3 | 0 | 0 |

## Other classes

| Class | Total | Open | In progress | Resolved |
|---|---|---|---|---|
| Needs validation | 4 | 4 | 0 | 0 |
| Hardening | 24 | 24 | 0 | 0 |
| Risk accepted | 0 | 0 | 0 | 0 |
| Rejected suspicions (no SEC id, listed in COVERAGE.md) | 98 | N/A | N/A | N/A |
| Not applicable areas (listed in COVERAGE.md) | 8 | N/A | N/A | N/A |

Remediation progress: 0 of 31 findings resolved (0%).

## Findings index

Sorted by priority, then CVSS score (highest first), then id.

| ID | Severity | CVSS | Priority | Title | Component | Confidence | Status |
|---|---|---|---|---|---|---|---|
| SEC-004 | Unscored | N/A | P1 | Per-address rate limits can be bypassed: the default TRUSTED_PROXIES trusts every private address, and IPv6 keys use the full address | Deployment configuration (docker-compose.yml, entrypoint, Caddyfile) and the rate limiters in AppServiceProvider | Medium | OPEN |
| SEC-001 | Medium | 5.9 | P2 | A removed member's export download link still downloads the whole library for up to 24 hours | kinlore-api exports: signed export download route (ExportController) | High | OPEN |
| SEC-005 | Unscored | N/A | P2 | Every route accepts a 520 MB request body from anonymous clients, with no read timeout | Web server and PHP configuration (Caddyfile, nginx.conf, zz-uploads.ini, php-kinlore.ini) and Laravel request capture | Medium | OPEN |
| SEC-006 | Unscored | N/A | P2 | Large-dimension images use about 1 GB of RAM per upload | kinlore-api photo processing: MomentService::processPhoto and storePreviews (Intervention Image, GD driver) | Medium | OPEN |
| SEC-008 | Unscored | N/A | P2 | A demoted member keeps edit and delete rights over the kids they created; the api.md role table says family cannot | kinlore-api authorization policies (KidPolicy, MomentPolicy) and API documentation | High | OPEN |
| SEC-002 | Medium | 6.3 | P3 | Sign-in response time shows which email addresses have an account | kinlore-api authentication: web sign-in (WebAuthController) and API sign-in (AuthService) | Medium | OPEN |
| SEC-003 | Low | 2.3 | P3 | An upload with another member's device_asset_id deletes that member's failed video | kinlore-api moments upload: failed-video replacement step (MomentService) | High | OPEN |
| SEC-007 | N/A | N/A | P3 | Dependencies with published advisories: laravel/framework 13.43.0 and symfony 8.1.10/8.1.11 (no reachable path found) | PHP dependencies (kinlore-api/composer.lock) | High | OPEN |
| SEC-009 | N/A | N/A | P3 | No HSTS header on any HTTPS deployment | HTTP security headers (SecurityHeaders middleware, Caddyfiles, nginx.conf) | High | OPEN |
| SEC-010 | N/A | N/A | P3 | An admin transfer that interleaves with a demote or delete request can leave the server with no admin | kinlore-api member management (MemberController) | Medium | OPEN |
| SEC-011 | N/A | N/A | P3 | Sync push accepts change lists of any length | kinlore-api sync push (PushSyncRequest, SyncService) | High | OPEN |
| SEC-012 | N/A | N/A | P3 | Unused package route POST /resend/webhook is public, unsigned and unthrottled | Third-party package resend/resend-laravel (auto-discovered route) | High | OPEN |
| SEC-013 | N/A | N/A | P3 | ffmpeg and ffprobe parse untrusted video files with no protocol or format whitelist and no sandbox | kinlore-api video processing (ProcessVideoJob, MomentService, Debian ffmpeg 7.1.5) | Medium | OPEN |
| SEC-014 | N/A | N/A | P3 | The application connects to PostgreSQL as a superuser | Database deployment (docker-compose.yml, .env.example) | Medium | OPEN |
| SEC-015 | N/A | N/A | P3 | The Secure flag of the session, remember and XSRF cookies follows APP_URL only | kinlore-api session configuration (config/session.php) and entrypoint | High | OPEN |
| SEC-016 | N/A | N/A | P3 | No security event log: sign-in, setup and admin actions leave no trace | kinlore-api logging | High | OPEN |
| SEC-017 | N/A | N/A | P4 | Wrong input types give HTTP 500, and passwords longer than 72 bytes are silently cut | kinlore-api request validation (LoginRequest, StoreMomentRequest, UpdateMomentRequest, password fields) | High | OPEN |
| SEC-018 | N/A | N/A | P4 | Anyone who knows a member's email can block that member's sign-in (per-email limit) | kinlore-api login rate limiter (AppServiceProvider) | High | OPEN |
| SEC-019 | N/A | N/A | P4 | Invitation tokens are stored in clear text | kinlore-api invitations (InvitationController, AuthService, invitations table) | High | OPEN |
| SEC-020 | N/A | N/A | P4 | Upload response returns raw storage paths and EXIF data in data.media | kinlore-api moment upload response (MomentController, Media model) | High | OPEN |
| SEC-021 | N/A | N/A | P4 | Like, comment and comment list work on moments of a deleted kid, which every other endpoint hides | kinlore-api interactions (Like/Comment/ListMomentComments requests) | High | OPEN |
| SEC-022 | N/A | N/A | P4 | Deleting a user cascades to their kids and moments at the database level | Database schema (foreign keys on kids and media) | Medium | OPEN |
| SEC-023 | N/A | N/A | P4 | The client file extension becomes the storage key, the S3 Content-Type and the export file name | kinlore-api upload storage (MomentService) and export (BuildExportJob) | High | OPEN |
| SEC-024 | N/A | N/A | P4 | Signed HLS links keep working after member removal and after the kid is deleted | kinlore-api signed HLS routes (MomentController, MomentService) | High | OPEN |
| SEC-025 | N/A | N/A | P4 | No storage quota per member, and the ffmpeg timeout is longer than the video job timeout | kinlore-api uploads and video queue (ProcessVideoJob, laravel-ffmpeg config, supervisord) | High | OPEN |
| SEC-026 | N/A | N/A | P4 | After sign-out, the timeline and photos stay readable in the same browser | kinlore-api web timeline cache headers (WebAuthController, MomentController) | High | OPEN |
| SEC-027 | N/A | N/A | P4 | The CSP allows inline script and any HTTPS image or media source | kinlore-api SecurityHeaders middleware and two Blade views | High | OPEN |
| SEC-028 | N/A | N/A | P4 | Logs can hold exception messages with SQL bindings, and user text can forge log lines | kinlore-api logging of exceptions (MomentController, MomentService, SyncService, LineFormatter) | Medium | OPEN |
| SEC-029 | N/A | N/A | P4 | Container and service hardening gaps: root supervisor, no capability drop, unauthenticated internal Redis and SeaweedFS, plain HTTP on all interfaces by default | Docker image and compose stack; host-install systemd units | Medium | OPEN |
| SEC-030 | N/A | N/A | P4 | Supply-chain pinning: floating base image tags, GitHub Actions by tag, no CI permissions block, git npm dependency without integrity hash | Dockerfile, docker-compose.yml, GitHub Actions workflows, kinlore-api npm dependencies | High | OPEN |
| SEC-031 | N/A | N/A | P4 | Secret handling details: seeded admin password stays in the container environment, SETUP_TOKEN has no minimum length, old default passwords | Deployment secrets (docker-compose.yml, AuthService setup token) | Medium | OPEN |

## Detailed records

### SEC-001: A removed member's export download link still downloads the whole library for up to 24 hours

- **Finding ID:** SEC-001
- **Title:** A removed member's export download link still downloads the whole library for up to 24 hours
- **Classification:** Confirmed
- **Severity:** Medium
- **CVSS version:** 4.0
- **CVSS score:** 5.9
- **CVSS vector:** `CVSS:4.0/AV:N/AC:L/AT:P/PR:H/UI:N/VC:H/VI:N/VA:N/SC:N/SI:N/SA:N`
- **CVSS rationale:** AV:N the signed link works over the internet. AC:L. AT:P the link must have been obtained (GET /api/v1/exports, admin only) less than 24 hours before the member was removed. PR:H obtaining the link needs the admin role; the flaw is that removal does not revoke the link. UI:N. VC:H the ZIP holds every photo, video and the data of the family. VI:N VA:N. The independent checker would score PR:N (8.2 High, CVSS:4.0/AV:N/AC:L/AT:P/PR:N/UI:N/VC:H/VI:N/VA:N/SC:N/SI:N/SA:N) because at use time the removed member has no privilege. The coordinator keeps PR:H (5.9 Medium) because obtaining the link required the admin role. The real range is 5.9 to 8.2.
- **Remediation priority:** P2
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api exports: signed export download route (ExportController)
- **Affected endpoints:** GET /api/v1/exports/{export}/download (R-16); GET /api/v1/exports (R-14), which issues the 24-hour link
- **Affected identities:** Removed member who was the admin when the link was issued; Anyone who holds such a link
- **Affected files:** `kinlore-api/app/Http/Controllers/Api/ExportController.php` lines 48-63 (check at 50-53); `kinlore-api/app/Models/Export.php` lines 46-56; `kinlore-api/database/migrations/2026_01_01_000001_create_kinlore_tables.php` lines 161; `kinlore-api/app/Http/Controllers/Api/MemberController.php` lines 83-106
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-863; CWE-613. OWASP API 2023: API5:2023. OWASP Top 10 2021: A01:2021. ASVS 4.0.3: V4.1.5.
- **Description:** The export download route checks the `download` permission only when the export still has a user. Member removal sets `exports.user_id` to null. The check is then skipped and the signed link returns the ZIP of the whole family library.
- **Root cause:** The condition `if ($export->user && ! $export->user->hasPermission('download'))` fails open when the user is null. The foreign key `exports.user_id` uses `nullOnDelete()`.
- **Existing protections:** The link is signed and expires after 24 hours. The `download` permission is checked when the user still exists. Member removal deletes the member's tokens, but the signed link does not depend on a token.
- **Prerequisites:** The person got a `download_url` from GET /api/v1/exports while they were the admin, less than 24 hours before removal. The admin role was then given to another member, and the new admin removed this person. Any other deletion of the user row has the same effect.
- **Evidence:** ExportController.php:50-53: `if ($export->user && ! $export->user->hasPermission('download')) { return ApiResponse::error('You do not have permission to download.', 403); }`. Migration line 161: `user_id ... nullOnDelete()`. Export.php:54 builds the 24-hour link.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: yes. Limitations: Reproduced with a throw-away PHPUnit test on SQLite in memory (scratchpad C/AuditCTest.php::test_c1_removed_ex_admin_keeps_a_working_export_link, result OK, 4 tests). Not run against a live Docker stack.
- **Impact:** A person who was removed from the family can download a ZIP of every original photo and video, with all comments and kid data, for up to 24 hours after removal. Each GET /api/v1/exports call before removal makes a new 24-hour link, so the window can start later than the removal.
- **Affected scope:** All installs (Docker and host) at commit 0901aa7. Only exports created by a member who is later removed.
- **Related instances:** SEC-024: signed HLS links also keep working after member removal. Shared theme: removal does not revoke links.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-863](https://cwe.mitre.org/data/definitions/863.html) (accessed 2026-12-04); [CWE-613](https://cwe.mitre.org/data/definitions/613.html) (accessed 2026-12-04); [CVSS v4.0 Specification](https://www.first.org/cvss/v4.0/specification-document) (accessed 2026-12-04)
- **Recommended remediation:** Fail closed. In ExportController::download answer 403 when `$export->user` is null or no longer has the `download` permission.
- **Alternative remediation:** Also require that the export user is still the admin, because exports are an admin function (docs/reference/api.md section 8).
- **Implementation considerations:** Keep the existing 403 for a family owner without `download`. The throw-away test from workstream C can be copied into the repo with the assertion changed to `assertForbidden()`.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Mobile and web only open `download_url`. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: One condition in one controller and one feature test.
- **Remediation dependencies:** None
- **Acceptance criteria:** A signed link whose export user was deleted answers 403.; A link of a current admin still answers 200.; A link of a family owner without `download` still answers 403.
- **Required regression tests:** Feature test: admin transfers the role, new admin removes the old admin, the saved link answers 403.; Optional: a demoted admin's link answers 403 if the admin-only rule is added.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-002: Sign-in response time shows which email addresses have an account

- **Finding ID:** SEC-002
- **Title:** Sign-in response time shows which email addresses have an account
- **Classification:** Confirmed
- **Severity:** Medium
- **CVSS version:** 4.0
- **CVSS score:** 6.3
- **CVSS vector:** `CVSS:4.0/AV:N/AC:L/AT:P/PR:N/UI:N/VC:L/VI:N/VA:N/SC:N/SI:N/SA:N`
- **CVSS rationale:** AV:N AC:L. AT:P the time gap must be large enough to measure over the network; this depends on CPU speed and BCRYPT_ROUNDS (the gap exists at the default cost 12, small on fast CPUs, large on a Raspberry Pi or small VPS). PR:N UI:N. VC:L the attacker learns only whether an email has an account. VI:N VA:N.
- **Remediation priority:** P3
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** kinlore-api authentication: web sign-in (WebAuthController) and API sign-in (AuthService)
- **Affected endpoints:** POST /login (R-51); POST /api/auth/login (R-03), when BCRYPT_ROUNDS is not 12
- **Affected identities:** Anonymous client on the internet or the home network with a list of candidate emails
- **Affected files:** `kinlore-api/app/Http/Controllers/WebAuthController.php` lines 26-38; `kinlore-api/vendor/laravel/framework/src/Illuminate/Auth/SessionGuard.php` lines 433-459, 503-512; `kinlore-api/vendor/laravel/framework/src/Illuminate/Support/Timebox.php`; `kinlore-api/vendor/laravel/framework/src/Illuminate/Auth/AuthManager.php` lines 134; `kinlore-api/app/Services/AuthService.php` lines 25, 210-218 (dummy hash at 212-213)
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-208; CWE-204. OWASP API 2023: API2:2023. OWASP Top 10 2021: A07:2021. ASVS 4.0.3: None.
- **Description:** The web sign-in checks a password only when the email exists. Laravel pads a failed attempt to 200 ms. An unknown email answers after about 200 ms. A known email answers after one bcrypt check, which can take longer than 200 ms. The API sign-in uses a dummy hash with a fixed cost of 12, so it leaks in the same way when BCRYPT_ROUNDS is not 12.
- **Root cause:** `Auth::guard('web')->attempt()` returns early for an unknown email (`! is_null($user) && validateCredentials(...)`). The Timebox hides the gap only when bcrypt takes less than 200 ms. The API dummy hash is a cost-12 constant instead of a hash made with the configured cost.
- **Existing protections:** Laravel Timebox (200 ms). The same error text for both cases. throttle:login 5 per minute per IP and 10 per minute per email. The per-email limit does not stop one try for each of many emails, and the per-IP limit can be bypassed (SEC-004).
- **Prerequisites:** KINLORE_WEB_TIMELINE is on (default true, config/app.php:68). The server CPU is slow enough, or BCRYPT_ROUNDS is above 12, that the gap can be measured over the network.
- **Evidence:** WebAuthController.php:30 `if (! Auth::guard('web')->attempt([...]))`. SessionGuard.php:505 `$validated = ! is_null($user) && $this->provider->validateCredentials($user, $credentials);`. AuthService.php:212-213 fixed cost-12 dummy hash.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: yes. Limitations: In-process timing only (scratchpad A/AuthAuditTest.php::test_web_login_timing_known_vs_unknown_email and A/AuthAuditCost13Test.php), Apple M3 Pro, median of 8 tries. Cost 12: web known 208/218 ms vs unknown 206/205 ms. Cost 13: web known 409 ms vs unknown 207 ms; API known 410 ms vs unknown 210 ms (the independent check quotes 453 ms vs 209 ms). The checker measured 219 ms for one bcrypt check at cost 12. Network timing was not measured.
- **Impact:** An attacker learns which addresses are members of the family server. This helps targeted password guessing (SEC-004) and phishing. It gives no data access by itself.
- **Affected scope:** All installs with the web timeline on. The API path is affected only when BCRYPT_ROUNDS is not 12.
- **Related instances:** API sign-in: the dummy hash in AuthService.php:212-213 is fixed at cost 12.; With HASH_DRIVER=argon2id, `Hash::check` on the bcrypt dummy would throw and an unknown email would get 500 instead of 422 (static reasoning, not run; HASH_DRIVER is not a documented Kinlore setting).
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-208](https://cwe.mitre.org/data/definitions/208.html) (accessed 2026-12-04); [CWE-204](https://cwe.mitre.org/data/definitions/204.html) (accessed 2026-12-04); [CVSS v4.0 Specification](https://www.first.org/cvss/v4.0/specification-document) (accessed 2026-12-04)
- **Recommended remediation:** Use one credential check for both paths. Add an AuthService method that runs `Hash::check` against the user's hash or against a dummy hash. Make the dummy with the configured hasher and cost (for example `Hash::make(Str::random(32))` once per worker). Call it from AuthService::login and WebAuthController::login, then call `Auth::guard('web')->login($user, $remember)` and keep the session regenerate and version lines.
- **Alternative remediation:** Pad every failed sign-in to a minimum response time above the bcrypt time.
- **Implementation considerations:** Keep the shared login limiter, the remember cookie and the intended redirect. Octane workers keep a static dummy hash for the life of the worker; this is fine because it holds no secret.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. The request and response stay the same for kinlore-mobile and resources/web; the login page is a Blade form. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: One shared service method, two callers and two tests.
- **Remediation dependencies:** None
- **Acceptance criteria:** POST /login with an unknown email calls `Hash::check` exactly once.; At cost 12 and cost 13 the median time for known and unknown emails differs by less than 10 percent.; All WebAuthTest tests still pass (intended redirect, remember cookie, shared throttle, same message).
- **Required regression tests:** A WebAuthTest copy of LoginTest::test_an_unknown_email_still_checks_a_password_hash for POST /login.; A unit test that the dummy hash passes `Hash::info()` for the configured driver and cost.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-003: An upload with another member's device_asset_id deletes that member's failed video

- **Finding ID:** SEC-003
- **Title:** An upload with another member's device_asset_id deletes that member's failed video
- **Classification:** Confirmed
- **Severity:** Low
- **CVSS version:** 4.0
- **CVSS score:** 2.3
- **CVSS vector:** `CVSS:4.0/AV:N/AC:L/AT:P/PR:L/UI:N/VC:N/VI:L/VA:N/SC:N/SI:N/SA:N`
- **CVSS rationale:** AV:N AC:L. AT:P the victim must have a video in `failed` status. Its device_asset_id is readable by any member through GET /api/v1/moments (Moment.php:188) and the sync pull (SyncService.php:403). PR:L a member who may add content. VI:L deletes one failed moment and its original file. VA:N (one record, counted in VI:L; changed from VA:L by the independent check). VC:N.
- **Remediation priority:** P3
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api moments upload: failed-video replacement step (MomentService)
- **Affected endpoints:** POST /api/v1/moments (R-35); Read paths for the asset id: GET /api/v1/moments (R-34), POST /api/v1/sync/pull (R-47)
- **Affected identities:** Signed-in member with the add_content permission
- **Affected files:** `kinlore-api/app/Services/MomentService.php` lines 102-107, 880-883; `kinlore-api/app/Policies/MomentPolicy.php` lines 32-42; `kinlore-api/app/Models/Moment.php` lines 188; `kinlore-api/app/Services/SyncService.php` lines 403
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-639. OWASP API 2023: API1:2023. OWASP Top 10 2021: A01:2021. ASVS 4.0.3: V4.2.1.
- **Description:** When a new upload arrives, the server deletes every failed video moment of the same kid with the same device_asset_id. It does not check who owns the failed moment and does not call MomentPolicy::delete. A member can delete another member's failed video by sending that member's asset id.
- **Root cause:** The replacement query in MomentService.php:103-107 filters on kid, device_asset_id and `video_status = failed` only. It has no owner filter and no policy check.
- **Existing protections:** DELETE /api/v1/moments/{moment} and sync delete both check `can('delete')`. This path checks nothing. Only failed videos are affected. GET /api/v1/kids/{kid}/moments/uploaded-identifiers excludes failed videos (MomentService.php:880-883), but the moment list and the sync pull show the asset id.
- **Prerequisites:** A signed-in member with add_content. Another member has a video moment in `failed` status on a kid.
- **Evidence:** MomentService.php:103-107: `$kid->moments()->where('device_asset_id', $data['device_asset_id'])->where('video_status', VideoStatus::Failed)->whereKeyNot($moment->id)->get()->each(fn (Moment $failed) => $this->deleteMoment($failed));`
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: yes. Limitations: Reproduced with scratchpad C/AuditCTest.php::test_c2_family_member_deletes_partner_failed_video_through_upload (direct DELETE gets 403; upload with the partner's asset id gets 201 and the partner's moment is soft-deleted). The Android collision variant was not tested on devices.
- **Impact:** A family member can remove a partner's or the admin's failed video moment and its stored original, which the policy forbids. Failed videos are already broken, so the impact is low.
- **Affected scope:** All installs. Only moments in `failed` video status.
- **Related instances:** Honest variant: device_asset_id is the phone's media-library asset id (kinlore-mobile src/components/MediaPicker.tsx:216). On Android these are short per-device numbers, so two members' phones can collide and an honest upload can delete the other member's failed video (not tested on devices).
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-639](https://cwe.mitre.org/data/definitions/639.html) (accessed 2026-12-04); [CVSS v4.0 Specification](https://www.first.org/cvss/v4.0/specification-document) (accessed 2026-12-04)
- **Recommended remediation:** Limit the replacement to failed moments of the same user: add `->where('user_id', $user->id)` to the query (the phone re-uploads its own assets).
- **Alternative remediation:** Filter the failed moments with `$user->can('delete', $failed)` before deleting them. This still allows an admin or partner upload to replace other members' failed videos, and does not fix the honest Android collision.
- **Implementation considerations:** The existing test test_a_new_upload_replaces_the_failed_video_of_the_same_asset (same user) must keep passing.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. kinlore-mobile re-uploads failed videos as the same user. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: One query condition and one test.
- **Remediation dependencies:** None
- **Acceptance criteria:** An upload with another member's failed device_asset_id leaves that moment in place.; The existing same-user replacement test still passes.
- **Required regression tests:** The C-2 test with `assertNotSoftDeleted` on the other member's moment.; The existing same-user replacement test.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-004: Per-address rate limits can be bypassed: the default TRUSTED_PROXIES trusts every private address, and IPv6 keys use the full address

- **Finding ID:** SEC-004
- **Title:** Per-address rate limits can be bypassed: the default TRUSTED_PROXIES trusts every private address, and IPv6 keys use the full address
- **Classification:** Needs validation
- **Severity:** Unscored
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored until validated. The app side is reproduced: a client with a private source address can choose its own limiter key. Whether internet clients reach the container with a private source address (IPv6 relay, Docker Desktop, rootless Docker) depends on Docker networking on a real host, which was not checked. If only LAN devices are affected the attack vector is adjacent; if internet clients are affected it is network. The score must be set after the live check.
- **Remediation priority:** P1
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** Deployment configuration (docker-compose.yml, entrypoint, Caddyfile) and the rate limiters in AppServiceProvider
- **Affected endpoints:** POST /login (R-51); POST /api/auth/login (R-03); POST /api/auth/register (R-08); GET /api/auth/invitations/{token} (R-02); POST /setup (R-56); GET /invite/{token} (R-49); The api limiter for requests without a user
- **Affected identities:** Any device on the home network or another private network in front of the server; Internet client with an IPv6 /64 on a host install or behind a proxy that passes IPv6 clients; Possibly any internet client when Docker relays the connection so that the source is the bridge gateway (not validated)
- **Affected files:** `kinlore-api/config/app.php` lines 61-62; `docker-compose.yml` lines 121; `kinlore-api/app/Providers/AppServiceProvider.php` lines 29-30, 40-49; `kinlore-api/docker/Caddyfile` lines 21-24; `kinlore-api/docker/entrypoint.sh` lines 87; `deploy/docker/reverse-proxy.yml` lines 14; `deploy/bare-metal/env.example` lines 42; `kinlore-api/vendor/laravel/framework/src/Illuminate/Http/Middleware/TrustProxies.php` lines 22-27
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-348; CWE-307. OWASP API 2023: API2:2023; API8:2023. OWASP Top 10 2021: A05:2021; A07:2021. ASVS 4.0.3: V2.2.1.
- **Description:** The Docker default trusts every private address range as a proxy. A request from such an address may set X-Forwarded-For, and Laravel then uses that value as the client address. Each request can therefore get a new rate-limiter key. Per-IP limiters also key on the full IPv6 address, so one /64 gives many keys. The built-in HTTPS mode has no proxy in front, but it inherits the proxy default.
- **Root cause:** docker-compose.yml:121 sets `TRUSTED_PROXIES: ${TRUSTED_PROXIES:-127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16}`. AppServiceProvider limiters use `->by($request->ip())` with the full address. The compose `:-` form replaces an empty value with the default, so an owner cannot set "no trusted proxy" today.
- **Existing protections:** The per-email sign-in limit (10 per minute per account, AppServiceProvider.php:44) still holds. Invitation tokens (48 characters) and the generated setup token (40 characters) cannot be guessed. deploy/docker/reverse-proxy.yml narrows the list to the gateway. Host installs default to TRUSTED_PROXIES=127.0.0.1.
- **Prerequisites:** Docker deployment with the base docker-compose.yml and no TRUSTED_PROXIES set. The client reaches the container from a private address (LAN device, or possibly an internet client relayed through the Docker gateway). For the IPv6 part: a host install or a proxy that passes IPv6 clients.
- **Evidence:** docker-compose.yml:121 (default list above). AppServiceProvider.php:43 `Limit::perMinute(5)->by('ip:'.$request->ip())`. Tests: A/AuthAuditTest.php::test_forwarded_for_from_a_private_address_bypasses_the_per_ip_login_limit (source 192.168.1.50 with a new X-Forwarded-For per request: 422 x8, no 429; control from 203.0.113.7: 422 x5 then 429). D/AuditDProxyTest.php (REMOTE_ADDR 172.18.0.1 with a new X-Forwarded-For: 422 x9; without the header 6 tries with 6 emails: 429 on the 6th).
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: yes. Limitations: App side reproduced in throw-away PHPUnit tests. Not validated: the source address that the API container sees for IPv6 clients, Docker Desktop and rootless Docker on a real host; whether 0.0.0.0 publishing also listens on IPv6; FrankenPHP REMOTE_ADDR handling with Caddy trusted_proxies. The IPv6 /64 key case was reasoned from code, not tested.
- **Impact:** Per-IP limits on sign-in, setup, register and invitation check stop working for these attackers. Only the per-email limit remains (10 per minute per account, about 14,400 guesses per day, minimum password length 8, no common-password check). Email checks with SEC-002 are not limited. Where every client appears as the gateway and sends no header, all clients share one per-IP bucket, so 5 failed sign-ins per minute from anyone block sign-in for the whole family. Logged client addresses can be forged. A short owner-chosen SETUP_TOKEN could be guessed before the first admin exists (SEC-031).
- **Affected scope:** Docker installs that use the base docker-compose.yml without deploy/docker/reverse-proxy.yml and without TRUSTED_PROXIES. The IPv6 key part also affects host installs.
- **Related instances:** SEC-018: the per-email limiter shares the limiter design; fix both with one key helper.; SEC-031: SETUP_TOKEN has no minimum length.; tests.yml docker step "Links use https behind a trusted proxy" relies on the current default.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-348](https://cwe.mitre.org/data/definitions/348.html) (accessed 2026-12-04); [CWE-307](https://cwe.mitre.org/data/definitions/307.html) (accessed 2026-12-04)
- **Recommended remediation:** (1) Default TRUSTED_PROXIES to no trusted proxy in direct mode: when KINLORE_DOMAIN is set (built-in HTTPS) and the owner did not set TRUSTED_PROXIES, the entrypoint sets none for both Laravel and Caddy. Keep the exact gateway in deploy/docker/reverse-proxy.yml. (2) Key per-IP limits on the /64 prefix for IPv6 addresses, through one helper used by every limiter in AppServiceProvider. (3) Reject a SETUP_TOKEN shorter than 32 characters (tracked in SEC-031).
- **Alternative remediation:** Narrow the compose default to the compose network gateway only, and keep the private-range default only for plain-HTTP mode as documented.
- **Implementation considerations:** Change the compose `${TRUSTED_PROXIES:-...}` form so an empty value is possible. Update the tests.yml docker step. The release notes must tell owners whose proxy runs on another LAN machine to set TRUSTED_PROXIES. Validate on a real Linux Docker host before and after the change.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Web timeline: None. Server owners: Owners whose reverse proxy runs on another LAN machine (not deploy/docker/reverse-proxy.yml) must set TRUSTED_PROXIES after the update, or links become http and limits count the proxy address. The release notes must say so. Must ship together: no.
- **Estimated effort:** M: Compose and entrypoint change, a shared limiter key helper, test and CI updates, release notes, and a check on a live Docker host.
- **Remediation dependencies:** Infrastructure access: a real Linux Docker host to see the source address for LAN, port-forwarded internet, IPv6, Docker Desktop and rootless clients.
- **Acceptance criteria:** With the Docker default, X-Forwarded-For from 192.168.x.x does not change the limiter key.; With KINLORE_DOMAIN set and no TRUSTED_PROXIES, a request from 172.18.0.1 with X-Forwarded-For 198.51.100.1 has `$request->ip() === '172.18.0.1'` and the 6th failed sign-in in a minute gets 429.; Six tries from six addresses in one IPv6 /64 get 429 on the 6th.; Reverse-proxy mode still sees the real client address.
- **Required regression tests:** TrustedProxiesTest update for the new default and the built-in HTTPS case.; A login limiter test with IPv6 addresses in one /64.; Updated tests.yml docker step for the proxy default.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-005: Every route accepts a 520 MB request body from anonymous clients, with no read timeout

- **Finding ID:** SEC-005
- **Title:** Every route accepts a 520 MB request body from anonymous clients, with no read timeout
- **Classification:** Needs validation
- **Severity:** Unscored
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored until validated. The finding is from static reading only. Whether PHP max_input_time counts wall time (and so stops a slow body) is not verified, and no slow-body or large-JSON test was run. The availability impact is therefore not shown yet.
- **Remediation priority:** P2
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** Web server and PHP configuration (Caddyfile, nginx.conf, zz-uploads.ini, php-kinlore.ini) and Laravel request capture
- **Affected endpoints:** Any POST, for example POST /api/auth/login (R-03), POST /resend/webhook (R-53) and unknown paths; Slow readers: GET /api/v1/moments/{moment}/file/{type} (R-43, R-65) and GET /api/v1/exports/{export}/download (R-16)
- **Affected identities:** Anonymous client with a few TCP connections; Member with a token (slow reads of originals or exports)
- **Affected files:** `kinlore-api/docker/zz-uploads.ini` lines 2-6; `deploy/bare-metal/php-kinlore.ini` lines 3-7; `kinlore-api/docker/Caddyfile` lines 13, 41; `deploy/bare-metal/nginx.conf` lines 12, 24-29; `kinlore-api/vendor/laravel/framework/src/Illuminate/Http/Request.php` lines 554-557
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-400; CWE-770. OWASP API 2023: API4:2023. OWASP Top 10 2021: A05:2021. ASVS 4.0.3: None.
- **Description:** The upload limits are global PHP settings. PHP reads a POST body up to post_max_size (520 MB) before the script runs, while the request holds one of at most 20 PHP threads. Laravel decodes any JSON body during Request::capture(), before routing and authentication. No layer sets a read timeout.
- **Root cause:** docker/Caddyfile:41 says `No body size limit or timeout here`; nginx uses `client_max_body_size 0`. post_max_size=520M and memory_limit=1G apply to every route. Request.php:554-557 decodes JSON bodies in createFromBase.
- **Existing protections:** max_input_time=300 (it may count CPU time, not wall time; unverified). Rate limits run only after the body is read and decoded.
- **Prerequisites:** Network access to the server. For the slow-read variant: a member token.
- **Evidence:** Caddyfile:41 `# No body size limit or timeout here: PHP limits uploads (zz-uploads.ini); a timeout would cut long uploads and exports.` Request.php:554-557 `if ($newRequest->isJson()) { $newRequest->request->replace($newRequest->json()->all()); }`.
- **Validation:** Method: static. Reproduced: no. Independently verified: yes. Limitations: Static only. Steps to validate on a local Docker instance: (a) open 20 connections that send a POST with Content-Length 500000000 at 1 byte per second, then check that /api/health stops answering; (b) send one 500 MB valid JSON array and measure container memory. Caddy default timeouts were not read.
- **Impact:** If confirmed, a few anonymous connections can take the whole family server offline through thread exhaustion. A few large JSON bodies can use about 1 GB of RAM each, which can cause an out-of-memory kill on a small host.
- **Affected scope:** All Docker installs (FrankenPHP/Caddy) and host installs with the shipped nginx or Caddy files.
- **Related instances:** SEC-011: sync push has no row limit; the same remediation adds it.; SEC-012: /resend/webhook is one more anonymous POST target.; SEC-006: upload memory use.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-400](https://cwe.mitre.org/data/definitions/400.html) (accessed 2026-12-04); [CWE-770](https://cwe.mitre.org/data/definitions/770.html) (accessed 2026-12-04)
- **Recommended remediation:** In both Caddyfiles limit the request body for every route except the upload route, for example a matcher `@small not path /api/v1/moments` with `request_body @small { max_size 10MB }` (size it above the largest sync push). Add `servers { timeouts { read_header 30s } }`. Behind nginx: `client_max_body_size 10m` by default and `520m` only in `location = /api/v1/moments`. Add a maximum row count to PushSyncRequest (SEC-011).
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Check the largest batch that kinlore-mobile/src/api/sync.ts pushes before choosing the size. A body timeout would cut long uploads and exports; use a header timeout, not a body timeout. Host-install owners must update their copy of the web server file; the release notes should say so.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None if the limit is above real payloads. Check the largest batch kinlore-mobile/src/api/sync.ts pushes before choosing the size. Web timeline: None. The web timeline only sends GET requests. Server owners: Host-install owners must apply the new limits to their nginx or Caddy file. Must ship together: no.
- **Estimated effort:** M: Two Caddyfiles, nginx.conf, a validation rule, and a validation run on a live stack.
- **Remediation dependencies:** SEC-011 (sync push row limit).; A live Docker/FrankenPHP stack to validate before and after.
- **Acceptance criteria:** A 50 MB JSON POST to /api/auth/login gets 413 from the web server without reaching PHP.; A 400 MB video upload to /api/v1/moments still works.; A connection that sends only headers is closed after the header timeout.
- **Required regression tests:** A Caddy adapt check (`frankenphp adapt --config docker/Caddyfile`) that asserts the request_body limit.; A PHP test for the sync push row maximum.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-006: Large-dimension images use about 1 GB of RAM per upload

- **Finding ID:** SEC-006
- **Title:** Large-dimension images use about 1 GB of RAM per upload
- **Classification:** Needs validation
- **Severity:** Unscored
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored until validated. The memory use was measured with a local script on Homebrew PHP, not through the HTTP upload path in the Docker image. The GD build in the image decides whether the result is unbounded memory or a PHP fatal error; this was not checked.
- **Remediation priority:** P2
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** kinlore-api photo processing: MomentService::processPhoto and storePreviews (Intervention Image, GD driver)
- **Affected endpoints:** POST /api/v1/moments (R-35), photo path including HEIC through heif-dec
- **Affected identities:** Member with add_content; Honest member who uploads a very large panorama
- **Affected files:** `kinlore-api/app/Services/MomentService.php` lines 96-97, 144-197, 232-285; `kinlore-api/vendor/intervention/image-laravel/config/intervention-image.php` lines 19; `kinlore-api/docker/zz-uploads.ini` lines 4; `kinlore-api/docker/Caddyfile` lines 13
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-409; CWE-400. OWASP API 2023: API4:2023. OWASP Top 10 2021: A04:2021. ASVS 4.0.3: None.
- **Description:** The server decodes an uploaded image fully, twice, with no check of width times height. A PNG or JPEG can compress a huge uniform image to a few hundred KB. A 420 KB PNG of 12000 x 12000 pixels made the PHP process reach 1015 MB RSS.
- **Root cause:** No getimagesize or pixel limit before `Image::decodePath` (MomentService.php:232-285). With this GD build the GD memory is outside PHP memory_limit.
- **Existing protections:** 500 MB file size limit, 60 uploads per minute per user, memory_limit=1G. With an external libgd, GD memory is not counted in memory_limit. With the bundled libgd, the 1 GB limit would end the request with a fatal error that `catch (\Throwable)` cannot catch.
- **Prerequisites:** A member with add_content. Up to 60 uploads per minute per user and up to KINLORE_PHP_THREADS (20) at the same time.
- **Evidence:** Local measurement: scratchpad C/mkbomb.py made a 420 KB PNG of 12000 x 12000 pixels; C/decode.php with the same Intervention calls as storePreviews printed process max RSS 1015 MB. The independent check re-measured RSS 1015 MB while PHP's own peak was 17 MB. At 20000 x 20000 pixels the bitmap alone is 1.6 GB.
- **Validation:** Method: static+runtime. Reproduced: no. Independently verified: yes. Limitations: Memory use measured with a local script (`php -d memory_limit=1G decode.php bomb12k.png`), not against the HTTP stack or the Docker image. The bundled-GD fatal-error variant (orphaned media row and original file, upload lock held for 600 s) follows from PHP semantics but was NOT reproduced; treat it as a possibility, not a fact.
- **Impact:** A handful of parallel uploads can exhaust host memory. On a home server the kernel then kills FrankenPHP, Postgres or SeaweedFS and the family loses service. If the fatal-error variant applies, each failed attempt leaves a media row in `processing`, its original file (up to 500 MB) and a held lock; the app retries 5xx, which repeats this.
- **Affected scope:** All installs that accept photo uploads. Exact behaviour depends on the GD build.
- **Related instances:** SEC-005 and SEC-025: other resource limits on uploads.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-409](https://cwe.mitre.org/data/definitions/409.html) (accessed 2026-12-04); [CWE-400](https://cwe.mitre.org/data/definitions/400.html) (accessed 2026-12-04)
- **Recommended remediation:** Before `Image::decodePath`, read the header size with `getimagesize($source)` (for HEIC: after heif-dec, or with heif-info). Answer 422 above a pixel limit, for example 120 megapixels (iPhone 48 MP and panoramas of about 63 MP stay allowed). Decode once and reuse the image for the thumbnail.
- **Alternative remediation:** Also register a shutdown cleanup or a scheduled sweep of media rows in `processing` that have no moment.
- **Implementation considerations:** Check the GD build in the Docker image first, because it decides which failure mode applies. kinlore-mobile already treats 422 as a permanent failure.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: No required change. kinlore-mobile/src/services/uploadFailure.ts already treats 422 as permanent. Optional: a clear "photo too large" message in the upload queue UI. Web timeline: None. The web timeline does not upload. Server owners: None. Must ship together: no.
- **Estimated effort:** S: A header check before decoding, one decode instead of two, and two tests.
- **Remediation dependencies:** Check of the GD build in the Docker image (live stack or image inspection).
- **Acceptance criteria:** A 20000 x 20000 PNG answers 422 with no media row and no stored file.; A 48 MP JPEG still uploads.; Peak memory for an allowed photo stays under about 400 MB.
- **Required regression tests:** Feature test: upload a small PNG whose header says 20000 x 20000 (fixture built like mkbomb.py), expect 422, an empty media table and an empty fake disk.; Feature test: a normal photo still gets 201.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-007: Dependencies with published advisories: laravel/framework 13.43.0 and symfony 8.1.10/8.1.11 (no reachable path found)

- **Finding ID:** SEC-007
- **Title:** Dependencies with published advisories: laravel/framework 13.43.0 and symfony 8.1.10/8.1.11 (no reachable path found)
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening: the advisories are present in the dependency graph, but no reachable path was found in this app. Laravel 13.43.0 already caps the exponent in getSize(), and 14 extreme inputs failed validation in under 5 ms. The Symfony advisories touch code paths the app does not use. composer audit reports the Laravel advisory as severity high; the advisory's own CVSS vector was not recorded by the auditor.
- **Remediation priority:** P3
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** PHP dependencies (kinlore-api/composer.lock)
- **Affected endpoints:** POST /api/v1/moments (R-35); PUT /api/v1/moments/{moment} (R-37); POST /api/v1/sync/push (R-48) (routes with numeric `between` rules)
- **Affected identities:** Signed-in member with add_content (Laravel advisory); no anonymous route has a numeric rule
- **Affected files:** `kinlore-api/composer.lock`; `kinlore-api/app/Http/Requests/Api/StoreMomentRequest.php` lines 17-20, 46-47; `kinlore-api/app/Http/Requests/Api/UpdateMomentRequest.php` lines 36; `kinlore-api/app/Services/SyncService.php` lines 293; `kinlore-api/vendor/laravel/framework/src/Illuminate/Validation/Concerns/ValidatesAttributes.php` lines 524, 2968-2988
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-400. OWASP API 2023: API8:2023. OWASP Top 10 2021: A06:2021. ASVS 4.0.3: V14.2.1.
- **Description:** composer audit (exit 4) lists six advisories. laravel/framework v13.43.0: PKSA-7567-ypy7-f3yn / CVE-2026-142610 / GHSA-c25c-x5r7-2v5m, numeric validation exponent resource exhaustion, fixed in 13.44.1. symfony/http-kernel v8.1.11: CVE-2026-133743. symfony/routing v8.1.11: CVE-2026-133746 and CVE-2026-133754. symfony/mailer v8.1.10: CVE-2026-133751 and CVE-2026-133755. All Symfony fixes are in 8.1.12.
- **Root cause:** The locked versions are below the fixed versions.
- **Existing protections:** 13.43.0 caps the exponent at +/-1000 in getSize() (ValidatesAttributes.php:2968-2988); between, max and min call getSize() (line 524). The unguarded BigNumber/BigDecimal uses (gt/lt/gte/lte against another field, multiple_of: lines 1352, 1399, 1446, 1493, 1983) are not used in app/. Laravel does not use Symfony's FragmentHandler or Symfony's UrlGenerator. The app sends no mail (MAIL_MAILER=log).
- **Prerequisites:** For the Laravel advisory: a signed-in member with add_content. For the Symfony advisories: none reachable.
- **Evidence:** composer audit --locked --format=json, exit 4 (see TEST_RESULTS.md). Numeric rules such as `'height_cm' => 'sometimes|nullable|numeric|between:1,250'` in StoreMomentRequest.php.
- **Validation:** Method: static+runtime. Reproduced: no. Independently verified: yes. Limitations: The independent checker sent 14 extreme inputs (1e999999999, 1E999999999, 1e+999999999, leading space, 1e1000, 1e9999999999999999999 and others); all failed validation in under 5 ms. The exact remaining path that the Laravel advisory describes was not identified.
- **Impact:** No impact found. If a remaining path exists, one member could tie up PHP threads and slow or stop the server. No data exposure.
- **Affected scope:** All installs built from this composer.lock.
- **Related instances:** SEC-012 and SEC-030: dependency hygiene (unused package, pinning).
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-400](https://cwe.mitre.org/data/definitions/400.html) (accessed 2026-12-04)
- **Recommended remediation:** Update laravel/framework to 13.44.1 or later and symfony/* to 8.1.12 or later in the next routine dependency update.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Run the full test suite and composer audit after the update.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. No API change. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: A composer update and a test run.
- **Remediation dependencies:** None
- **Acceptance criteria:** `composer audit --locked` lists no laravel/framework or symfony advisory.; The test suite passes.
- **Required regression tests:** Feature test: POST /api/v1/moments with height_cm=1e999999999 and a value near the edge returns 422 fast.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-008: A demoted member keeps edit and delete rights over the kids they created; the api.md role table says family cannot

- **Finding ID:** SEC-008
- **Title:** A demoted member keeps edit and delete rights over the kids they created; the api.md role table says family cannot
- **Classification:** Needs validation
- **Severity:** Unscored
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored: this needs a product decision. The behaviour matches docs/reference/api.md:34-35, docs/app/family-and-permissions.md:32 and both policies. Only the `family` row of the role table (api.md:25) contradicts it. If the owner decides that demotion must remove creator rights, it becomes an authorization flaw and must be scored then.
- **Remediation priority:** P2
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api authorization policies (KidPolicy, MomentPolicy) and API documentation
- **Affected endpoints:** PUT/PATCH /api/v1/kids/{kid} (R-25); DELETE /api/v1/kids/{kid} (R-26); PUT /api/v1/moments/{moment} (R-37); DELETE /api/v1/moments/{moment} (R-38); POST /api/v1/sync/push (R-48), kids and moments updated/deleted
- **Affected identities:** Member with role family who owns kids (a former partner or admin demoted by the admin)
- **Affected files:** `kinlore-api/app/Policies/KidPolicy.php` lines 24, 31-39; `kinlore-api/app/Policies/MomentPolicy.php` lines 32-42; `kinlore-api/app/Http/Controllers/Api/MemberController.php` lines 51-74; `docs/reference/api.md` lines 25, 34-35; `docs/app/family-and-permissions.md` lines 32
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-863. OWASP API 2023: API5:2023. OWASP Top 10 2021: A01:2021. ASVS 4.0.3: None.
- **Description:** Kid ownership (`kids.user_id`) gives edit and delete rights independent of role. A family member cannot create a kid (KidPolicy.php:24), so the case exists only after an admin demotes a partner or former admin who owns kids. The demoted member can still edit or delete those kids and every moment on them, including moments other members uploaded.
- **Root cause:** KidPolicy.php:31-34 `return $user->canManageContent() || $user->id === (int) $kid->user_id;` and MomentPolicy.php:34-36 add a creator clause. Demotion (MemberController.php:51-74) changes the role only and does not move kids.
- **Existing protections:** None for this case. The user documentation allows it on purpose. The mobile app mirrors the code.
- **Prerequisites:** An admin demotes a partner or former admin who created kids to role family.
- **Evidence:** Probe P3 (scratchpad B/AuditBProbeTest.php::test_p3_demoted_creator_keeps_kid_rights): after demotion the member edits the admin's moment (200), renames the kid (200) and deletes the kid (200, soft delete); afterwards the admin's GET /api/v1/moments returns 0 moments.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: yes. Limitations: Behaviour reproduced on SQLite in memory. Whether it is a flaw is a product decision.
- **Impact:** A demoted member can still hide a whole child's timeline from every member (soft delete, no restore endpoint; restore only by SQL) and rewrite or delete photos uploaded by others on that child. Moment deletes remove files after commit.
- **Affected scope:** Installs where an admin has demoted a member who owns kids.
- **Related instances:** docs/reference/api.md section 1 role table row `family` (line 25) contradicts the rules list (lines 34-35) and docs/app/family-and-permissions.md:32.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-863](https://cwe.mitre.org/data/definitions/863.html) (accessed 2026-12-04)
- **Recommended remediation:** Option A (recommended unless the owner wants demotion to remove creator rights): keep the rule, fix the `family` row at docs/reference/api.md:25, and tell the admin in the demotion flow that kid ownership stays.
- **Alternative remediation:** Option B: on a demotion to family (MemberController::update) move the member's kids to the admin, as removal does (MemberController.php:93), or drop the creator clause for role family in both policies. Change the three mobile files in the same release.
- **Implementation considerations:** The decision must be made by the product owner. Option B changes behaviour in the mobile app and must ship with it.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: Option A: none. Option B: kinlore-mobile src/screens/settings/ChildrenScreen.tsx, src/screens/settings/EditChildScreen.tsx and src/hooks/useCanEditMoment.ts must drop or narrow the `kid.userId === user.id` clause in the same release. Web timeline: None. The web timeline is read-only. Server owners: None. Must ship together: yes.
- **Estimated effort:** S: Option A is a documentation change. Option B is a policy or controller change plus three mobile files (M).
- **Remediation dependencies:** Product decision by the owner between option A and option B.
- **Acceptance criteria:** One rule in api.md section 1, family-and-permissions.md, both policies and the app.; With option B, a demoted member gets 403 on PUT/DELETE of their former kid and of other members' moments on it, and sync push answers `forbidden`.
- **Required regression tests:** Demotion, then PUT/DELETE kid and another member's moment through REST and sync push, with the expected result for the chosen rule.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-009: No HSTS header on any HTTPS deployment

- **Finding ID:** SEC-009
- **Title:** No HSTS header on any HTTPS deployment
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: the coordinator reclassified it from Confirmed (D.md) to Hardening. Both shipped web server setups redirect http to https, current browsers upgrade typed addresses, and an attack needs an on-path attacker plus a plain-http first visit. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** HTTP security headers (SecurityHeaders middleware, Caddyfiles, nginx.conf)
- **Affected endpoints:** All HTTPS responses, mainly GET/POST /login (R-50, R-51) and GET/POST /setup (R-55, R-56)
- **Affected identities:** Active network attacker between a member and the server (public Wi-Fi, hostile LAN)
- **Affected files:** `kinlore-api/app/Http/Middleware/SecurityHeaders.php` lines 20-36; `kinlore-api/docker/Caddyfile` lines 27-46; `deploy/bare-metal/Caddyfile` lines 22-41; `deploy/bare-metal/nginx.conf` lines 6-31; `docs/self-hosting/https-and-reverse-proxy.md`
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-319. OWASP API 2023: API8:2023. OWASP Top 10 2021: A02:2021; A05:2021. ASVS 4.0.3: V14.4.5.
- **Description:** Nothing sends Strict-Transport-Security. Caddy's automatic HTTPS redirects port 80 to 443 but adds no HSTS. An on-path attacker can answer the first plain-HTTP request and serve a stripped /login page.
- **Root cause:** SecurityHeaders.php sets no HSTS header, and neither Caddyfile nor nginx.conf adds one.
- **Existing protections:** The HTTP to HTTPS redirect. The Secure cookie flag (when APP_URL is https). Current browsers upgrade typed addresses.
- **Prerequisites:** An active network attacker on the path. The server is on HTTPS. The member types the host name without https://, follows an old http:// link, or the attacker injects an http:// request.
- **Evidence:** D/AuditDTest.php::test_headers_on_pages_json_and_media output for GET https://localhost/login: `XFO=DENY HSTS=NULL`. `grep -rn -i "strict-transport" kinlore-api/app deploy kinlore-api/docker docs` finds nothing.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Header absence shown in a throw-away test and by grep. No SSL-stripping attack was run.
- **Impact:** The attacker can capture a member's email and password from a stripped page. The same credentials work on /api/auth/login with the member's full mobile-API rights. With a non-Secure cookie (SEC-015) the attacker can hijack the session without any typing.
- **Affected scope:** All HTTPS installs (built-in Caddy HTTPS, reverse proxy, nginx with certbot). Plain-HTTP home installs are not in scope of this header.
- **Related instances:** SEC-015: Secure cookie flag follows APP_URL only.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-319](https://cwe.mitre.org/data/definitions/319.html) (accessed 2026-12-04)
- **Recommended remediation:** In SecurityHeaders, when `$request->isSecure()` is true, add `Strict-Transport-Security: max-age=31536000`, without includeSubDomains by default (a home domain can have other hosts). isSecure() follows X-Forwarded-Proto from trusted proxies, so this also works behind a proxy.
- **Alternative remediation:** Add the header in the Caddyfiles and the proxy documentation instead of the middleware.
- **Implementation considerations:** Do not send it on plain HTTP. Optionally mention it in the proxy docs.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. The mobile app does not read HSTS. A plain-HTTP home install is not affected because the header is sent only on HTTPS. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: One header in one middleware and one test.
- **Remediation dependencies:** None
- **Acceptance criteria:** An https request to /login, /timeline and /web/api/v1/auth/me returns the header.; An http request without a trusted X-Forwarded-Proto does not.
- **Required regression tests:** Feature test: get('https://localhost/login') has the header; get('http://localhost/login') does not; a trusted-proxy request with X-Forwarded-Proto https has it.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-010: An admin transfer that interleaves with a demote or delete request can leave the server with no admin

- **Finding ID:** SEC-010
- **Title:** An admin transfer that interleaves with a demote or delete request can leave the server with no admin
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: no attacker gain; the admin themself must send two requests at once. The effect is an availability problem for admin functions, recoverable by SQL. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** kinlore-api member management (MemberController)
- **Affected endpoints:** PATCH /api/v1/members/{user} (R-30); DELETE /api/v1/members/{user} (R-31)
- **Affected identities:** The admin (two devices or a retry)
- **Affected files:** `kinlore-api/app/Http/Controllers/Api/MemberController.php` lines 40-108 (51-59)
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-362. OWASP API 2023: API5:2023. OWASP Top 10 2021: A04:2021. ASVS 4.0.3: V11.1.6.
- **Description:** `can:admin` runs before the controller. Only the branch that sets role admin re-checks the caller under a row lock. A role change to partner or family of the new admin, or a delete of the new admin, runs without checking that the caller is still the admin and that the target is not the admin.
- **Root cause:** MemberController.php:51-59 locks the admin rows only when `$role === Role::Admin`. The update and destroy paths for other roles do not re-check under the lock.
- **Existing protections:** The lock stops two parallel transfers (MemberTest::test_a_parallel_second_transfer_is_refused_so_there_is_one_admin). It does not cover transfer plus demote or transfer plus delete.
- **Prerequisites:** The admin sends a transfer and a demote or delete of the same target at the same time.
- **Evidence:** Probe P8 (scratchpad B/AuditBProbeTest.php::test_p8_role_change_after_transfer_leaves_no_admin): after the transfer, the second request body runs with the admin object loaded before the transfer; `User::where('role','admin')->count()` = 0.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Sequence simulated in order on SQLite in memory. Real concurrency on PostgreSQL was not reproduced.
- **Impact:** The server has no admin. Members, invitations, exports and the family name cannot be managed. No artisan command sets a role, so recovery needs SQL. It breaks the documented rule "Exactly one admin at all times" (api.md section 1).
- **Affected scope:** All installs; needs a concurrent admin action.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-362](https://cwe.mitre.org/data/definitions/362.html) (accessed 2026-12-04)
- **Recommended remediation:** At the start of both transactions lock the admin rows and abort 409 unless the caller is still the admin (`User::where('role', Role::Admin)->lockForUpdate()->pluck('id')`). In update, refuse a role change of a target whose fresh role is admin. In destroy, refuse to delete a user whose fresh role is admin.
- **Alternative remediation:** Add an artisan command that sets the admin role, so an owner can recover without SQL.
- **Implementation considerations:** kinlore-mobile already handles 409 for transfers.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. 409 is already handled for transfers; kinlore-mobile shows an error for any non-2xx. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: Lock and re-check in two controller methods, two tests.
- **Remediation dependencies:** None
- **Acceptance criteria:** After a transfer to B, a stale request of the old admin that demotes or deletes B gets 409 and the admin count stays 1.
- **Required regression tests:** The P8 sequence for update and for destroy, expecting 409 and one admin.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-011: Sync push accepts change lists of any length

- **Finding ID:** SEC-011
- **Title:** Sync push accepts change lists of any length
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: members are trusted family and the effect is availability only; not load-tested. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api sync push (PushSyncRequest, SyncService)
- **Affected endpoints:** POST /api/v1/sync/push (R-48)
- **Affected identities:** Any signed-in member (rows of a member without permissions are rejected one by one but still processed)
- **Affected files:** `kinlore-api/app/Http/Requests/Api/PushSyncRequest.php` lines 20-25; `kinlore-api/app/Services/SyncService.php` lines 155-196 (178-184); `kinlore-api/docker/zz-uploads.ini` lines 3-4
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-770. OWASP API 2023: API4:2023. OWASP Top 10 2021: A04:2021. ASVS 4.0.3: None.
- **Description:** `changes.*.created`, `updated` and `deleted` are validated as `array` without `max`. Each row costs a validator run, a transaction and at least one query.
- **Root cause:** PushSyncRequest.php:25 `'changes.*.deleted' => 'sometimes|array',` and the per-row loop with DB::transaction in SyncService.php:178-184.
- **Existing protections:** throttle `sync` 300 per minute per user counts requests, not rows. Body limited to 520 MB, memory 1 GB.
- **Prerequisites:** A member token.
- **Evidence:** Probe P7 (scratchpad B/AuditBProbeTest.php::test_p7_sync_push_list_size_is_unbounded): 5000 random ids in `moments.deleted` accepted, 200, 0.88 s on in-memory SQLite.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Measured on SQLite in memory. On PostgreSQL each row is a round trip and a transaction; not load-tested.
- **Impact:** A member can tie up PHP threads (KINLORE_PHP_THREADS defaults to 20) and the database with a few large requests. Likelihood is low because members are trusted family.
- **Affected scope:** All installs.
- **Related instances:** SEC-005: the same row limit is part of its remediation.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-770](https://cwe.mitre.org/data/definitions/770.html) (accessed 2026-12-04)
- **Recommended remediation:** Add `max:` to each list (for example 1000) or one total row limit checked in PushSyncRequest; answer 422 above it.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** kinlore-mobile pushes all pending changes in one request. A generous limit (several thousand rows) avoids a client change in practice. A low limit needs client batching in the same release.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: Only if the limit is below a real offline backlog: kinlore-mobile src/services/SyncService.ts pushLocalChanges (about lines 210-277) must split changes into batches in the same release. A generous limit avoids this. Must ship together becomes true if a low limit is chosen. Web timeline: None. The web timeline does not sync. Server owners: None. Must ship together: no.
- **Estimated effort:** S: Validation rules and two tests; more if the app must batch.
- **Remediation dependencies:** None
- **Acceptance criteria:** A push with more rows than the limit gets 422 and no row is applied.
- **Required regression tests:** Push with exactly the limit and with limit+1 rows.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-012: Unused package route POST /resend/webhook is public, unsigned and unthrottled

- **Finding ID:** SEC-012
- **Title:** Unused package route POST /resend/webhook is public, unsigned and unthrottled
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: the app has no listener for the dispatched events, so a forged event has no effect today. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** Third-party package resend/resend-laravel (auto-discovered route)
- **Affected endpoints:** POST /resend/webhook (R-53)
- **Affected identities:** Anonymous client with network access
- **Affected files:** `kinlore-api/composer.json` lines 22; `kinlore-api/vendor/resend/resend-laravel/src/ResendServiceProvider.php` lines 70-83; `kinlore-api/vendor/resend/resend-laravel/routes/web.php` lines 5; `kinlore-api/vendor/resend/resend-laravel/src/Http/Controllers/WebhookController.php` lines 53-58; `kinlore-api/vendor/resend/resend-laravel/config/resend.php`
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-306; CWE-345. OWASP API 2023: API9:2023; API8:2023. OWASP Top 10 2021: A05:2021. ASVS 4.0.3: None.
- **Description:** The auto-discovered resend/resend-laravel package registers POST /resend/webhook by default with no middleware. It checks a signature only when RESEND_WEBHOOK_SECRET is set. The app sends no mail through Resend and sets no RESEND_* value. The route is undocumented.
- **Root cause:** Package default `'routes' => env('RESEND_ROUTES', true)` and `'middleware' => []`; the app keeps an unused dependency.
- **Existing protections:** No listener for Resend\Laravel\Events\* in app/, and no mail is sent (MAIL_MAILER=log).
- **Prerequisites:** Network access to the server.
- **Evidence:** Probe P5 (B/AuditBProbeTest.php::test_p5_package_routes): POST /resend/webhook {"type":"email.sent","data":[]} answers `200 Webhook handled`. D/AuditDTest.php: forged {"type":"email.bounced"} gives 200; an empty body gives 400. The route list shows middleware [].
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: No effect can be shown today because no listener exists.
- **Impact:** None today. A future listener (for example bounce handling) or a package update that acts on events would trust forged input. The route also skips every rate limit and is one more anonymous POST target (SEC-005).
- **Affected scope:** All installs.
- **Related instances:** Merged from B-5, C-9 and D-6.; SEC-005: extra anonymous POST target.; SEC-030: dependency hygiene.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-306](https://cwe.mitre.org/data/definitions/306.html) (accessed 2026-12-04); [CWE-345](https://cwe.mitre.org/data/definitions/345.html) (accessed 2026-12-04)
- **Recommended remediation:** Remove resend/resend-laravel if mail through Resend is not planned.
- **Alternative remediation:** Set RESEND_ROUTES=false (config key resend.routes) in docker-compose.yml and both env examples, or publish config/resend.php with 'routes' => false.
- **Implementation considerations:** Removing the package changes composer.lock; combine with SEC-007's dependency update.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. No client uses this route. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: Remove a dependency or set one config value, plus one test.
- **Remediation dependencies:** None
- **Acceptance criteria:** `php artisan route:list` has no resend/webhook.; POST /resend/webhook answers 404.
- **Required regression tests:** Extend OpenApiRoutesTest or add a route-list test that asserts no resend/* route exists.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-013: ffmpeg and ffprobe parse untrusted video files with no protocol or format whitelist and no sandbox

- **Finding ID:** SEC-013
- **Title:** ffmpeg and ffprobe parse untrusted video files with no protocol or format whitelist and no sandbox
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: no exploit path is known in the installed ffmpeg; this is defence in depth against future or unpatched demuxer bugs. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** kinlore-api video processing (ProcessVideoJob, MomentService, Debian ffmpeg 7.1.5)
- **Affected endpoints:** POST /api/v1/moments (R-35), which queues ProcessVideoJob
- **Affected identities:** Member with add_content who uploads a crafted MP4, MOV, MKV, WebM or AVI file
- **Affected files:** `kinlore-api/app/Services/MomentService.php` lines 343-344, 355-357, 469-501, 530-533, 611-628; `kinlore-api/docker/supervisord.conf`; `kinlore-api/Dockerfile` lines 16-24
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-918; CWE-250. OWASP API 2023: API7:2023. OWASP Top 10 2021: A10:2021. ASVS 4.0.3: V12.6.1.
- **Description:** ffmpeg runs with default protocols (file, http, https and others) and every demuxer. It runs as the same user as the web app, and that user can read bootstrap/cache/config.php with APP_KEY, the database password and the S3 keys.
- **Root cause:** No `-protocol_whitelist` and no `-f` or format whitelist in any ffmpeg or ffprobe call; the video worker shares the API container and user.
- **Existing protections:** finfo must detect a video, so a top-level HLS playlist or concat list cannot get in. Arguments are arrays (no shell). The worker runs as www-data, not root. Known nested-reference paths are believed closed in current ffmpeg, but this was not verified against the Debian trixie build.
- **Prerequisites:** A member with add_content and a future or unpatched ffmpeg demuxer bug.
- **Evidence:** `FFMpeg::fromDisk('local')->open($localStoragePath)` and `[$ffmpegBinary, '-y', '-i', $fullInputPath, ...]` with no `-protocol_whitelist` and no `-f`.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static only. ffmpeg was not run on hostile files.
- **Impact:** If a demuxer bug allows it: blind SSRF from the API container to internal services (the SeaweedFS filer on port 8888 has no auth and holds all media), or code execution that exposes all secrets.
- **Affected scope:** All installs that process videos.
- **Related instances:** SEC-029: unauthenticated internal SeaweedFS and Redis are the SSRF targets.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-918](https://cwe.mitre.org/data/definitions/918.html) (accessed 2026-12-04); [CWE-250](https://cwe.mitre.org/data/definitions/250.html) (accessed 2026-12-04)
- **Recommended remediation:** Start every ffmpeg and ffprobe call with `-protocol_whitelist file` and a format whitelist (`-format_whitelist mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi`), for example through a small wrapper binary set in FFMPEG_BINARIES and FFPROBE_BINARIES.
- **Alternative remediation:** Run the video worker in a separate container with no network access to SeaweedFS and no read access to bootstrap/cache.
- **Implementation considerations:** The existing video tests and a real HLS conversion must still pass.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Server-side processing only. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** M: A wrapper binary, config, a real HLS conversion check, and optionally a container split.
- **Remediation dependencies:** None
- **Acceptance criteria:** The existing video tests and a real HLS conversion pass.; ffprobe on a test file with an http:// reference refuses the protocol.
- **Required regression tests:** A unit test that the command arrays contain -protocol_whitelist, or that the wrapper is configured.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-014: The application connects to PostgreSQL as a superuser

- **Finding ID:** SEC-014
- **Title:** The application connects to PostgreSQL as a superuser
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: an attacker needs SQL injection or code execution in the API first, and none was found. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** Database deployment (docker-compose.yml, .env.example)
- **Affected endpoints:** All endpoints (database layer)
- **Affected identities:** An attacker who first gains SQL injection or code execution in the API
- **Affected files:** `docker-compose.yml` lines 17-20; `kinlore-api/.env.example` lines 30
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-250. OWASP API 2023: API8:2023. OWASP Top 10 2021: A05:2021. ASVS 4.0.3: None.
- **Description:** The official postgres image creates POSTGRES_USER as a superuser, and the app uses the same account (DB_USERNAME default kinlore_user). The host-install template uses DB_USERNAME=root.
- **Root cause:** One database account for the image's initial superuser and for the application.
- **Existing protections:** No host port for postgres. All SQL is parameterized (4 raw fragments are constant with bound values).
- **Prerequisites:** A SQL injection or code execution in the API.
- **Evidence:** docker-compose.yml:17-20 `POSTGRES_USER: ${DB_USERNAME:-kinlore_user}` and the api service `DB_USERNAME: ${DB_USERNAME:-kinlore_user}`; kinlore-api/.env.example:30 `DB_USERNAME=root`.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: The postgres image behaviour for POSTGRES_USER is taken from the image documentation and was not verified in a running container.
- **Impact:** Any future SQL injection would allow `COPY ... PROGRAM` (command execution in the postgres container) and access to every database in it.
- **Affected scope:** Docker installs; host installs that follow .env.example.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-250](https://cwe.mitre.org/data/definitions/250.html) (accessed 2026-12-04)
- **Recommended remediation:** Create a non-superuser owner role for the app (an init script in docker-entrypoint-initdb.d, or documented steps). Keep the superuser for migrations only if needed.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Existing installs already have data volumes with the superuser account; the migration path for them was not analysed by the auditor.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Web timeline: None. Server owners: Existing installs may need a manual step to create the new role; the exact steps were not analysed by the auditor. Must ship together: no.
- **Estimated effort:** M: Init script, upgrade steps for existing volumes, documentation and a deploy check.
- **Remediation dependencies:** None
- **Acceptance criteria:** `SELECT rolsuper FROM pg_roles WHERE rolname = current_user` is false for the app connection.
- **Required regression tests:** No PHPUnit test; a deploy check script.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-015: The Secure flag of the session, remember and XSRF cookies follows APP_URL only

- **Finding ID:** SEC-015
- **Title:** The Secure flag of the session, remember and XSRF cookies follows APP_URL only
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: it needs a configuration that the docs advise against (HTTPS with an http or placeholder APP_URL) plus an active network attacker. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api session configuration (config/session.php) and entrypoint
- **Affected endpoints:** Every web route: R-50 to R-52, R-54 to R-57, R-59 to R-66 (cookies kinlore-session, remember_web_*, XSRF-TOKEN)
- **Affected identities:** Active network attacker; Server on built-in HTTPS or behind a proxy with APP_URL empty, http://, or the compose default http://localhost:28461
- **Affected files:** `kinlore-api/config/session.php` lines 175; `docker-compose.yml` lines 116; `kinlore-api/docker/entrypoint.sh`; `docs/self-hosting/configuration.md` lines 171
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-614. OWASP API 2023: API8:2023. OWASP Top 10 2021: A05:2021. ASVS 4.0.3: V3.4.1.
- **Description:** The Secure cookie flag is decided at config load from APP_URL. The rest of the app treats APP_URL as optional: PublicUrl falls back to the request address and the entrypoint only prints a warning. A server on HTTPS with a placeholder APP_URL sends cookies without Secure.
- **Root cause:** config/session.php:175 `'secure' => env('SESSION_SECURE_COOKIE', str_starts_with((string) env('APP_URL'), 'https://'))`.
- **Existing protections:** The docs tell owners to set APP_URL to https (security.md:38). The root .env.example sets an https APP_URL.
- **Prerequisites:** HTTPS deployment with APP_URL not https. An active network attacker who makes the browser send one plain http:// request.
- **Evidence:** D/AuditDTest.php::test_cookie_secure_follows_app_url_not_request_scheme: https request with an http APP_URL gives XSRF-TOKEN, laravel-session and remember_web_* with secure=false. With secure=null (auto-detect) the remember cookie still has secure=false because it is queued and added after Response::prepare.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Throw-away test; no live network attack.
- **Impact:** The browser sends kinlore-session and the 30-day remember_web_* cookie in clear text before Caddy redirects. The attacker replays them and reads the whole family timeline and all originals (if the member may download) for up to 30 days. The web side is read-only, so no writes.
- **Affected scope:** HTTPS installs with an APP_URL that does not start with https://.
- **Related instances:** SEC-009: no HSTS.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-614](https://cwe.mitre.org/data/definitions/614.html) (accessed 2026-12-04)
- **Recommended remediation:** Make the default also true when KINLORE_DOMAIN is set, for example `env('SESSION_SECURE_COOKIE', str_starts_with(APP_URL, 'https://') || env('KINLORE_DOMAIN', '') !== '')`. Make the entrypoint warn loudly when KINLORE_DOMAIN is set and APP_URL is not https://.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Do not rely on `secure => null` (auto-detect): the remember cookie then stays non-Secure on https.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. The mobile app uses Sanctum tokens, not cookies; the web app sends cookies automatically. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: One config default, an entrypoint warning and tests.
- **Remediation dependencies:** None
- **Acceptance criteria:** With KINLORE_DOMAIN set and a placeholder APP_URL, the session, remember and XSRF-TOKEN cookies are Secure.; A plain-HTTP home install (no KINLORE_DOMAIN, http APP_URL) still signs in.
- **Required regression tests:** A config test for the KINLORE_DOMAIN rule.; WebAuthTest:168 extended to the remember cookie.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-016: No security event log: sign-in, setup and admin actions leave no trace

- **Finding ID:** SEC-016
- **Title:** No security event log: sign-in, setup and admin actions leave no trace
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: a detection gap, not an entry point. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P3
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api logging
- **Affected endpoints:** POST /api/auth/login (R-03); POST /login (R-51); POST /setup (R-56); POST /api/auth/register (R-08); PATCH /api/v1/members/{user} (R-30); DELETE /api/v1/members/{user} (R-31); POST /api/v1/invitations (R-20); DELETE /api/v1/invitations/{invitation} (R-21); POST /api/v1/exports (R-15)
- **Affected identities:** Owner who must detect an account takeover or a rogue admin
- **Affected files:** `kinlore-api/app/Services/AuthService.php` lines 75-97, 144-169, 210-228; `kinlore-api/app/Http/Controllers/Api/MemberController.php`; `kinlore-api/app/Http/Controllers/Api/InvitationController.php`; `kinlore-api/app/Http/Controllers/Api/ExportController.php`; `kinlore-api/docker/Caddyfile`
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-778. OWASP API 2023: None. OWASP Top 10 2021: A09:2021. ASVS 4.0.3: V7.1.3; V7.2.1; V7.2.2.
- **Description:** No code logs sign-in success or failure, setup, role change, member removal, password set by the admin, invitation create or revoke, or export request. The Caddyfile has no access log. The only trace is Docker stdout of errors.
- **Root cause:** No Log:: calls and no listeners for Illuminate\Auth\Events\Failed or Login (no Listeners directory).
- **Existing protections:** personal_access_tokens.last_used_at, invitations.invited_by and accepted_by, web session version.
- **Prerequisites:** None (detection gap).
- **Evidence:** `grep -rn "Log::" app` shows only media, sync and job logs (about 45 calls).
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Absence shown by grep of every Log:: and logger call.
- **Impact:** The owner cannot see brute force, sign-ins with a stolen token, role changes or password resets by an admin.
- **Affected scope:** All installs.
- **Related instances:** SEC-028: log content.
- **Documentation references:** [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-778](https://cwe.mitre.org/data/definitions/778.html) (accessed 2026-12-04)
- **Recommended remediation:** Log at warning (the default LOG_LEVEL) sign-in failure (email hash or lowercased email, IP), sign-in success, setup done, role change, member removal, password set by admin, invitation create and revoke, and export request. Never log passwords or tokens.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Client IPs in logs can be forged until SEC-004 is fixed.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Server-side only. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** M: Several events across services and controllers, each with a test.
- **Remediation dependencies:** None
- **Acceptance criteria:** Each event writes one line at the default LOG_LEVEL=warning.; No secret appears in the line.
- **Required regression tests:** Feature tests with Log::spy() for each event, asserting no password or token in the context.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-017: Wrong input types give HTTP 500, and passwords longer than 72 bytes are silently cut

- **Finding ID:** SEC-017
- **Title:** Wrong input types give HTTP 500, and passwords longer than 72 bytes are silently cut
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: error noise and weaker very long passwords; no data change and no access gained. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api request validation (LoginRequest, StoreMomentRequest, UpdateMomentRequest, password fields)
- **Affected endpoints:** POST /api/auth/login (R-03); POST /api/v1/moments (R-35); PUT /api/v1/moments/{moment} (R-37); POST /api/auth/register (R-08); PATCH /api/v1/members/{user} (R-30); POST /setup (R-56)
- **Affected identities:** Anonymous client (login); Member (moments); Any user who sets a password longer than 72 bytes
- **Affected files:** `kinlore-api/app/Http/Requests/Api/LoginRequest.php` lines 21; `kinlore-api/app/Http/Controllers/Api/AuthController.php` lines 68; `kinlore-api/app/Http/Requests/Api/StoreMomentRequest.php` lines 45, 68; `kinlore-api/app/Http/Requests/Api/UpdateMomentRequest.php` lines 28, 37; `kinlore-api/app/Services/MomentService.php` lines 687-690; `kinlore-api/app/Http/Requests/Api/RegisterRequest.php` lines 35; `kinlore-api/vendor/laravel/framework/src/Illuminate/Hashing/BcryptHasher.php` lines 42, 58-59
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-20; CWE-521. OWASP API 2023: API8:2023; API2:2023. OWASP Top 10 2021: A05:2021; A07:2021. ASVS 4.0.3: V5.1.4.
- **Description:** Rules do not pin the type, and the code after validation is strictly typed. A password sent as a JSON list gives 500 on POST /api/auth/login. A numeric exif_date gives a TypeError and 500 on moment create and update. The register password has no maximum length and bcrypt ignores bytes after 72.
- **Root cause:** `'password' => 'required'` without `string`; `date` accepts a number; MomentService::utc(?string) under strict_types; no `max:` and no bcrypt limit on password fields.
- **Existing protections:** APP_DEBUG=false in production hides the message (`{"success":false,"message":"Server error"}`). Login is throttled 5 per minute per IP. WebLoginRequest already has max 255.
- **Prerequisites:** None for the 500 on login; a member for moments.
- **Evidence:** A/AuthAuditTest.php::test_password_sent_as_list: 500. B/AuditBInputProbeTest.php: `I1 login password array=500`; `I3 story with numeric exif_date=500 ... MomentService::utc(): Argument #1 ($date) must be of type ?string, int given`; I2: register with an 86-character password gives 201, then login with the same first 72 characters and another tail gives 200.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Throw-away tests on SQLite in memory with debug on.
- **Impact:** Error-log noise and 500 answers; no data change. Only very long passwords lose their tail.
- **Affected scope:** All installs.
- **Related instances:** Merged from A-5, B-4 and B-10.; R-30 and R-56 allow 255 characters, more than 72 bytes.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-20](https://cwe.mitre.org/data/definitions/20.html) (accessed 2026-12-04); [CWE-521](https://cwe.mitre.org/data/definitions/521.html) (accessed 2026-12-04)
- **Recommended remediation:** LoginRequest: turn an int or float password into a string in prepareForValidation, then validate `'password' => 'required|string|max:255'`. Store/UpdateMomentRequest: `exif_date` with `string|date`. Password fields on register, member update and setup: reject more than 72 bytes with 422.
- **Alternative remediation:** Set the bcrypt hashing `limit` (BCRYPT_LIMIT) and return 422 when it is exceeded.
- **Implementation considerations:** A password sent as a JSON number (12345678) must still sign in.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: The app must show the 422 field message for the password maximum length. The screens that send passwords are src/screens/onboarding/RegisterScreen.tsx, src/screens/onboarding/LoginScreen.tsx and src/screens/settings/MemberDetailScreen.tsx; check their length limit and error display when the server rule changes. kinlore-mobile sends the password as a string (src/api/auth.ts:63) and exif_date as ISO strings (src/api/moments.ts:44,123), so the type rules need no change. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: Rule changes in four FormRequests and tests.
- **Remediation dependencies:** None
- **Acceptance criteria:** Password as list or object gives 422 with a password error.; Password as JSON number 12345678 still signs in.; Numeric exif_date gives 422 on create and update.; A 73-byte password gets 422.
- **Required regression tests:** LoginTest cases for list, object and number.; Story with numeric exif_date; PUT with numeric exif_date.; 72 and 73 bytes on each password field.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-018: Anyone who knows a member's email can block that member's sign-in (per-email limit)

- **Finding ID:** SEC-018
- **Title:** Anyone who knows a member's email can block that member's sign-in (per-email limit)
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: an earlier deliberate trade-off; phones that are already signed in keep working and no account is taken over. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api login rate limiter (AppServiceProvider)
- **Affected endpoints:** POST /api/auth/login (R-03); POST /login (R-51) (shared limiter)
- **Affected identities:** Anonymous client who knows the member's email and has 2 source addresses per minute
- **Affected files:** `kinlore-api/app/Providers/AppServiceProvider.php` lines 42-45; `kinlore-api/vendor/laravel/framework/src/Illuminate/Routing/Middleware/ThrottleRequests.php` lines 155-166
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-645. OWASP API 2023: API2:2023. OWASP Top 10 2021: A07:2021. ASVS 4.0.3: V2.2.1.
- **Description:** The per-email limit (10 per minute) counts every try for that email from any address, before the password check. Ten wrong tries per minute keep the real member at 429 even with the right password.
- **Root cause:** The per-email key is the email alone; ThrottleRequests counts every request before the controller runs.
- **Existing protections:** Existing app tokens keep working. Accounts are not taken over.
- **Prerequisites:** The member's email and enough source addresses (trivial with SEC-004).
- **Evidence:** A/AuthAuditTest.php::test_per_email_limit_locks_out_the_real_member: after 10 wrong tries from 10 addresses, the right password from a new address gets `api=429 web=429`.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Throw-away test on SQLite in memory with array cache.
- **Impact:** The member cannot sign in on a new phone or in the web timeline while the attack runs.
- **Affected scope:** All installs.
- **Related instances:** SEC-004: same limiter design; use one key helper.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-645](https://cwe.mitre.org/data/definitions/645.html) (accessed 2026-12-04)
- **Recommended remediation:** Key the per-email limit on email plus client network (IPv4 /24, IPv6 /64) at 10 per minute, and add a wider per-email limit (for example 50 per hour) that a single network cannot fill alone.
- **Alternative remediation:** Accept the trade-off and state in docs/self-hosting/security.md that a known email can be held at 429. Only a human can accept this risk.
- **Implementation considerations:** Counting only failed tries does not help, because the attacker's tries are failures.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Both clients already handle 429. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: Limiter keys in one provider and two tests.
- **Remediation dependencies:** SEC-004 (shared limiter key helper).
- **Acceptance criteria:** Ten wrong tries from one network do not block the right password from another network.; More than 10 tries per minute per email from one network still get 429.
- **Required regression tests:** Extend LoginTest::test_the_sign_in_limit_also_counts_per_email... with the two cases above.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-019: Invitation tokens are stored in clear text

- **Finding ID:** SEC-019
- **Title:** Invitation tokens are stored in clear text
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: the attacker must already read the database; a full backup also holds .env with APP_KEY and the media, which is worse anyway. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api invitations (InvitationController, AuthService, invitations table)
- **Affected endpoints:** POST /api/v1/invitations (R-20); GET /api/auth/invitations/{token} (R-02); GET /invite/{token} (R-49); POST /api/auth/register (R-08)
- **Affected identities:** Someone who reads the database but not the whole server (leaked PostgreSQL dump, read-only SQL bug)
- **Affected files:** `kinlore-api/database/migrations/2026_01_01_000001_create_kinlore_tables.php` lines 145; `kinlore-api/app/Http/Controllers/Api/InvitationController.php` lines 32-37; `kinlore-api/app/Services/AuthService.php` lines 65, 189
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-312. OWASP API 2023: API2:2023. OWASP Top 10 2021: A02:2021. ASVS 4.0.3: None.
- **Description:** The invitation token is saved and looked up as plain text, while Sanctum tokens are saved as sha256.
- **Root cause:** No hashing of invitation tokens at create and lookup.
- **Existing protections:** Tokens are 48 random characters, expire within 1 to 30 days, and are single use. The model hides the token in API output.
- **Prerequisites:** Read access to the database.
- **Evidence:** Migration line 145 (token column); InvitationController.php:32 `Str::random(48)`; AuthService.php:65 and 189 look up by the plain token.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static reading.
- **Impact:** Every pending invitation (up to 30 days) can be used to register a new member with the invitation's role, which gives ongoing access to new photos and a token.
- **Affected scope:** All installs with pending invitations.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-312](https://cwe.mitre.org/data/definitions/312.html) (accessed 2026-12-04)
- **Recommended remediation:** Store `hash('sha256', $token)`. Look up by the hash in findPendingInvitation and claimInvitation. A migration hashes the tokens of pending invitations. The links keep the plain token.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Existing pending invitation links must still work after the migration.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. kinlore-mobile and the invite page send the same token. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: Two lookups, one write, one data migration and tests.
- **Remediation dependencies:** None
- **Acceptance criteria:** The invitations table holds no plain token.; Existing pending invitation links still work after the migration.
- **Required regression tests:** SetupAndInvitationTest create, check and register with hashed storage.; A migration test for an existing pending invitation.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-020: Upload response returns raw storage paths and EXIF data in data.media

- **Finding ID:** SEC-020
- **Title:** Upload response returns raw storage paths and EXIF data in data.media
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: it reveals the storage layout to a member only; storage is not published. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api moment upload response (MomentController, Media model)
- **Affected endpoints:** POST /api/v1/moments (R-35)
- **Affected identities:** Member with add_content (on a duplicate upload the response returns the first uploader's media row)
- **Affected files:** `kinlore-api/app/Http/Controllers/Api/MomentController.php` lines 81-84; `kinlore-api/app/Models/Media.php` lines 253-297
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-200. OWASP API 2023: API3:2023. OWASP Top 10 2021: A01:2021. ASVS 4.0.3: None.
- **Description:** The upload response adds `media` from Media::toArray, the internal row with thumbnail_url, medium_url, hls_url, exif_data and processing_error. docs/reference/api.md section 6 says the payload has no file links.
- **Root cause:** `$response['media'] = $result['media']->fresh()->toArray()` uses the internal row instead of an API payload.
- **Existing protections:** SeaweedFS has no published port, so the paths cannot be fetched directly.
- **Prerequisites:** A member with add_content.
- **Evidence:** Probe P6 (B/AuditBProbeTest.php::test_p6_upload_response_has_storage_paths): 201 with `"thumbnail_url":"media/<kid>/<id>/thumbnail.jpg","medium_url":"media/<kid>/<id>/medium.jpg","exif_data":[]`.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Throw-away test.
- **Impact:** Low. Reveals the storage layout and media ids. processing_error could echo internal error text for a failed media row.
- **Affected scope:** All installs.
- **Related instances:** Documentation contradiction in docs/reference/api.md section 6.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-200](https://cwe.mitre.org/data/definitions/200.html) (accessed 2026-12-04)
- **Recommended remediation:** Drop `media` from the response, or return only id, type, status, file_size and mime_type. Update openapi.yaml.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** openapi.yaml must match the new response.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. kinlore-mobile only declares the type (src/types/api.ts:320-334) and reads no data.media field. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: One response change, OpenAPI and a test.
- **Remediation dependencies:** None
- **Acceptance criteria:** The POST /api/v1/moments response has no *_url, exif_data or processing_error keys.; openapi.yaml matches.
- **Required regression tests:** assertJsonMissingPath for data.media.thumbnail_url and the other keys.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-021: Like, comment and comment list work on moments of a deleted kid, which every other endpoint hides

- **Finding ID:** SEC-021
- **Title:** Like, comment and comment list work on moments of a deleted kid, which every other endpoint hides
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: all members could read those comments before the kid was deleted; no exposure beyond the family. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api interactions (Like/Comment/ListMomentComments requests)
- **Affected endpoints:** GET /api/v1/moments/{moment}/comments (R-39); POST /api/v1/moments/{moment}/comments (R-40); POST /api/v1/moments/{moment}/like (R-44); GET /web/api/v1/moments/{moment}/comments (R-64)
- **Affected identities:** Member with like or comment permission who knows the moment id (from an earlier sync)
- **Affected files:** `kinlore-api/app/Http/Requests/Api/LikeMomentRequest.php`; `kinlore-api/app/Http/Requests/Api/CommentMomentRequest.php`; `kinlore-api/app/Http/Requests/Api/ListMomentCommentsRequest.php`; `kinlore-api/app/Http/Requests/Api/ShowMomentRequest.php`; `kinlore-api/app/Http/Requests/Api/ServeMomentFileRequest.php`
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-863. OWASP API 2023: API1:2023. OWASP Top 10 2021: A01:2021. ASVS 4.0.3: None.
- **Description:** The interaction requests check `can('view', $moment)`, which is always true. ShowMomentRequest and ServeMomentFileRequest check `can('view', $moment->kid)`, which is 403 for a deleted kid.
- **Root cause:** Two different object checks for the same resource.
- **Existing protections:** None for this case.
- **Prerequisites:** A member with like or comment permission and a moment id of a deleted kid.
- **Evidence:** Probe P4 (B/AuditBProbeTest.php::test_p4_interactions_on_hidden_moment): `show=403 like=201 comment=201 list=200`.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Throw-away test.
- **Impact:** Writes to hidden content. A like or comment touches moments.updated_at, so the moment is sent again in sync pulls (as deleted).
- **Affected scope:** All installs with soft-deleted kids.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-863](https://cwe.mitre.org/data/definitions/863.html) (accessed 2026-12-04)
- **Recommended remediation:** Use `can('view', $moment->kid)` (or `Moment::has('kid')`) in the three requests.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** R-64 shares the controller and request with R-39.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Clients do not show moments of deleted kids. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: Three authorize() methods and one test.
- **Remediation dependencies:** None
- **Acceptance criteria:** The four calls return 403 (or 404) when the kid is soft-deleted.
- **Required regression tests:** P4 with expected 403.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-022: Deleting a user cascades to their kids and moments at the database level

- **Finding ID:** SEC-022
- **Title:** Deleting a user cascades to their kids and moments at the database level
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: it needs a millisecond race during member removal or a future code path that deletes users without moving kids first. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** Database schema (foreign keys on kids and media)
- **Affected endpoints:** DELETE /api/v1/members/{user} (R-31), the only path that deletes users
- **Affected identities:** None today (race with the removed member's own action)
- **Affected files:** `kinlore-api/database/migrations/2026_01_01_000001_create_kinlore_tables.php` lines 13, 49, 50, 79; `kinlore-api/app/Http/Controllers/Api/MemberController.php` lines 91-105
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-1188. OWASP API 2023: API8:2023. OWASP Top 10 2021: A04:2021. ASVS 4.0.3: None.
- **Description:** kids.user_id and media.user_id use cascadeOnDelete. The controller moves kids to the admin before `$user->delete()`, but a kid inserted by that member between the UPDATE (line 93) and the DELETE (line 104) is hard-deleted by the foreign key, with its moments and media rows. The files stay orphaned.
- **Root cause:** `$table->foreignId('user_id')->constrained()->cascadeOnDelete();` on kids and media.
- **Existing protections:** The reassignment runs in the same transaction; the window is milliseconds and needs the removed member's action.
- **Prerequisites:** The member creates a kid at the moment the admin removes them, or a future delete path skips the reassignment.
- **Evidence:** Migration line 13 (kids.user_id cascade), line 50 (media.user_id cascade), lines 49 and 79 (kid_id cascade).
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static only; the race was not run on PostgreSQL.
- **Impact:** Low likelihood; loss of the rows of one new kid. Larger risk if another delete path is added.
- **Affected scope:** All installs.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-1188](https://cwe.mitre.org/data/definitions/1188.html) (accessed 2026-12-04)
- **Recommended remediation:** Change kids.user_id and media.user_id to `restrictOnDelete()` (or nullable plus `nullOnDelete()`) in a new migration. Keep the reassignment.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** MemberTest must still pass.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Schema change only. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: One migration and one test.
- **Remediation dependencies:** None
- **Acceptance criteria:** Deleting a user who still owns a kid fails (restrict) or keeps the kid (null).; MemberTest still passes.
- **Required regression tests:** Delete a user with an owned kid through Eloquent and assert the kid survives or the delete fails.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-023: The client file extension becomes the storage key, the S3 Content-Type and the export file name

- **Finding ID:** SEC-023
- **Title:** The client file extension becomes the storage key, the S3 Content-Type and the export file name
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: the app origin serves the stored finfo MIME with nosniff, and SeaweedFS is not published. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api upload storage (MomentService) and export (BuildExportJob)
- **Affected endpoints:** POST /api/v1/moments (R-35); GET /api/v1/exports/{export}/download (R-16) (ZIP entry names); ?download=1 on R-43 and R-65
- **Affected identities:** Member with add_content who uploads a real JPEG named x.html
- **Affected files:** `kinlore-api/app/Services/MomentService.php` lines 138-140, 153; `kinlore-api/app/Jobs/BuildExportJob.php` lines 159-160; `kinlore-api/vendor/league/flysystem-aws-s3-v3/AwsS3V3Adapter.php` lines 156-159; `kinlore-api/vendor/league/mime-type-detection/src/FinfoMimeTypeDetector.php` lines 54-64
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-434; CWE-646. OWASP API 2023: API8:2023. OWASP Top 10 2021: A05:2021. ASVS 4.0.3: V12.3.1.
- **Description:** The storage key uses `getClientOriginalExtension()`, not the extension of the detected MIME type. The S3 adapter guesses the object Content-Type from the path extension.
- **Root cause:** MomentService.php:138 builds `original.{client extension}`.
- **Existing protections:** The app serves the original with the stored finfo MIME and nosniff. SeaweedFS is not published, has no anonymous identity, and the app makes no presigned URLs. The extension cannot hold / or \, so no traversal.
- **Prerequisites:** A member with add_content.
- **Evidence:** C/AuditCTest.php (test_c3_client_extension_reaches_the_storage_path): the key ends in /original.html, mime_type is image/jpeg, the file route answers Content-Type image/jpeg. With the S3 driver the object gets ContentType text/html.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Throw-away test with a fake disk; the S3 Content-Type follows from the adapter code.
- **Impact:** If an operator exposes SeaweedFS or adds presigned URLs, a JPEG/HTML polyglot is served as text/html. Export ZIPs and downloads carry misleading extensions (.html, .exe).
- **Affected scope:** All installs; risk only if storage is exposed.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-434](https://cwe.mitre.org/data/definitions/434.html) (accessed 2026-12-04); [CWE-646](https://cwe.mitre.org/data/definitions/646.html) (accessed 2026-12-04)
- **Recommended remediation:** Use `$extension = $file->guessExtension() ?? 'bin'` in MomentService.php:138.
- **Alternative remediation:** Also replace the extension of the Content-Disposition name with the same value.
- **Implementation considerations:** Duplicate detection uses MD5 and device_asset_id, not the name, so it is unchanged. original_filename is still stored and shown as sent.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. original_filename is still stored and shown as sent. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: One line and one test.
- **Remediation dependencies:** None
- **Acceptance criteria:** A JPEG named x.html is stored as original.jpg.; Duplicate detection is unchanged.
- **Required regression tests:** The C-6 test with assertStringEndsWith('/original.jpg', ...).
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-024: Signed HLS links keep working after member removal and after the kid is deleted

- **Finding ID:** SEC-024
- **Title:** Signed HLS links keep working after member removal and after the kid is deleted
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: the 6-hour lifetime is documented, and the holder could have saved the video during that time anyway. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api signed HLS routes (MomentController, MomentService)
- **Affected endpoints:** GET /api/v1/moments/{moment}/file/hls (R-41); GET /api/v1/moments/{moment}/file/{filename} (R-42); Links issued by GET /api/v1/moments/{moment}/playback (R-46, R-66)
- **Affected identities:** Removed member; Anyone holding a leaked master link, within 6 hours of playback
- **Affected files:** `kinlore-api/app/Http/Controllers/Api/MomentController.php` lines 274-314; `kinlore-api/app/Services/MomentService.php` lines 856-874
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-613. OWASP API 2023: API2:2023. OWASP Top 10 2021: A07:2021. ASVS 4.0.3: None.
- **Description:** The HLS signature is not bound to a member, and the signed routes do not check that the moment's kid still exists. ShowMomentRequest does check the kid, so playback refuses a new link, but old links keep working.
- **Root cause:** serveSignedHls checks only the signature.
- **Existing protections:** 6-hour expiry (docs/reference/api.md:146). A deleted moment answers 404.
- **Prerequisites:** A master link issued less than 6 hours earlier.
- **Evidence:** MomentController.php:274-314 serves HLS with signature only; MomentController.php:312 sets Access-Control-Allow-Origin *.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static reading; no test was recorded for this item.
- **Impact:** Low. A removed member or a link holder can keep streaming the video for up to 6 hours. Access-Control-Allow-Origin * lets any web page read a leaked link.
- **Affected scope:** All installs with videos.
- **Related instances:** SEC-001: export link after removal. Shared theme: removal does not revoke links.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-613](https://cwe.mitre.org/data/definitions/613.html) (accessed 2026-12-04)
- **Recommended remediation:** In serveSignedHls answer 404 when `$moment->kid` is null.
- **Alternative remediation:** Add the viewer's user id to the signed parameters and refuse the link when that user no longer exists.
- **Implementation considerations:** The URL is opaque to the clients, so adding a signed parameter needs no client change.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. The URL is opaque to kinlore-mobile and resources/web. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: One check, optionally a signed parameter, and tests.
- **Remediation dependencies:** Fix together with SEC-001 (same theme).
- **Acceptance criteria:** After DELETE /api/v1/kids/{kid}, an earlier signed HLS link answers 404.
- **Required regression tests:** PlaybackTest case for the deleted kid, and one for the removed user if the user id is added.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-025: No storage quota per member, and the ffmpeg timeout is longer than the video job timeout

- **Finding ID:** SEC-025
- **Title:** No storage quota per member, and the ffmpeg timeout is longer than the video job timeout
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: it needs a member with add_content; the effect is availability (disk and video queue). This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api uploads and video queue (ProcessVideoJob, laravel-ffmpeg config, supervisord)
- **Affected endpoints:** POST /api/v1/moments (R-35)
- **Affected identities:** Member with add_content
- **Affected files:** `kinlore-api/routes/api.php` lines 100-101; `kinlore-api/config/laravel-ffmpeg.php`; `kinlore-api/app/Jobs/ProcessVideoJob.php` lines 26-28; `kinlore-api/docker/supervisord.conf`; `kinlore-api/vendor/laravel/framework/src/Illuminate/Queue/Worker.php` lines 1134-1135
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-770. OWASP API 2023: API4:2023. OWASP Top 10 2021: A04:2021. ASVS 4.0.3: V12.1.3.
- **Description:** There is no quota, and one serial video queue serves everyone. The laravel-ffmpeg process timeout (3600 s) is longer than the job timeout (1800 s). On timeout the worker kills itself with SIGKILL, which does not stop the ffmpeg child process.
- **Root cause:** No quota check before storeFile; laravel-ffmpeg `timeout` 3600 versus ProcessVideoJob Timeout(1800).
- **Existing protections:** 60 uploads per minute per user; 500 MB per file. failed() deletes the job folder, so the ffmpeg child stops soon after.
- **Prerequisites:** A member with add_content.
- **Evidence:** config/laravel-ffmpeg.php `timeout` 3600, `threads` 12; ProcessVideoJob.php:26-28 Tries(1), Timeout(1800); Worker.php:1134-1135 SIGKILL.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static reading.
- **Impact:** A member can fill the disk (60 x 500 MB per minute, limited by bandwidth), or queue long, hard-to-transcode videos that each hold the only video worker for 30 minutes and delay every other member's videos for hours.
- **Affected scope:** All installs.
- **Related instances:** SEC-006 and SEC-005: other upload resource limits.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-770](https://cwe.mitre.org/data/definitions/770.html) (accessed 2026-12-04)
- **Recommended remediation:** Set the laravel-ffmpeg timeout below the job timeout (for example 1700). Reject videos longer than a set duration after ffprobe.
- **Alternative remediation:** Add a configurable storage quota (instance or member) checked before storeFile, answered with a non-retried 4xx such as 422.
- **Implementation considerations:** kinlore-mobile treats every 4xx except 408 and 429 as permanent; 507 would be retried, so do not use 507 for a quota.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: Only if a quota is added: the new status must be a non-retried 4xx for kinlore-mobile/src/services/uploadFailure.ts (507 would be retried). Web timeline: None. Server owners: A quota would be a new setting for owners. Must ship together: no.
- **Estimated effort:** M: Config change is small; duration limit and quota need code, settings and tests.
- **Remediation dependencies:** None
- **Acceptance criteria:** A job that reaches its timeout leaves no ffmpeg process.; An upload over the quota is refused before any byte is stored.
- **Required regression tests:** A config assertion that the ffmpeg timeout is less than the ProcessVideoJob Timeout.; A quota test if a quota is added.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-026: After sign-out, the timeline and photos stay readable in the same browser

- **Finding ID:** SEC-026
- **Title:** After sign-out, the timeline and photos stay readable in the same browser
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: it needs the next user of the same browser profile; no new data and no session. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api web timeline cache headers (WebAuthController, MomentController)
- **Affected endpoints:** GET /timeline (R-57); GET /web/api/v1/moments/{moment}/file/{type} (R-65); POST /logout (R-52)
- **Affected identities:** Person who uses the same browser profile after a member signs out (shared family or library computer)
- **Affected files:** `kinlore-api/app/Http/Controllers/Api/MomentController.php` lines 156-160, 311; `kinlore-api/app/Http/Controllers/WebAuthController.php` lines 41-49
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-525. OWASP API 2023: API8:2023. OWASP Top 10 2021: A04:2021. ASVS 4.0.3: V3.3.1; V8.2.1.
- **Description:** HTML without no-store stays eligible for the back/forward cache, so Back after sign-out can show the rendered timeline. Image files stay in the HTTP cache for an hour and are served without asking the server.
- **Root cause:** /timeline uses the Symfony default `no-cache, private`; media use `private, max-age=3600`; logout sends no Clear-Site-Data.
- **Existing protections:** `private` keeps shared caches out. JSON data is no-cache. Sign-out ends the session, so new data requests get 401.
- **Prerequisites:** Access to the same browser profile after sign-out.
- **Evidence:** D/AuditDTest.php output: `/timeline CC=no-cache, private`, `file CC=max-age=3600, private`.
- **Validation:** Method: static+runtime. Reproduced: yes. Independently verified: no (workstream auditor only). Limitations: Header values shown in a test; browser bfcache behaviour was not checked by hand.
- **Impact:** The next user of the browser sees thumbnails and photos the member saw.
- **Affected scope:** All installs with the web timeline on.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-525](https://cwe.mitre.org/data/definitions/525.html) (accessed 2026-12-04)
- **Recommended remediation:** Send `Cache-Control: no-store` on /timeline. Send `Clear-Site-Data: "cache"` on the POST /logout response.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Media can keep `private, max-age` for speed, because the mobile app shares these routes; Clear-Site-Data handles the browser cache.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. The mobile app does not use /timeline or /logout. resources/web needs no change. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** XS: Two headers and header assertions.
- **Remediation dependencies:** None
- **Acceptance criteria:** /timeline has no-store.; The /logout response has Clear-Site-Data: "cache".
- **Required regression tests:** Header assertions in WebAuthTest.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-027: The CSP allows inline script and any HTTPS image or media source

- **Finding ID:** SEC-027
- **Title:** The CSP allows inline script and any HTTPS image or media source
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: no HTML injection point was found, so it does not enable an attack today. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** kinlore-api SecurityHeaders middleware and two Blade views
- **Affected endpoints:** HTML pages, mainly GET /setup (R-55) and GET /timeline (R-57)
- **Affected identities:** Only relevant if a future change adds an HTML injection
- **Affected files:** `kinlore-api/app/Http/Middleware/SecurityHeaders.php` lines 24, 32; `kinlore-api/resources/views/setup.blade.php` lines 41-61; `kinlore-api/resources/views/timeline.blade.php` lines 9-19
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-693. OWASP API 2023: API8:2023. OWASP Top 10 2021: A05:2021. ASVS 4.0.3: V14.4.3.
- **Description:** The CSP has `script-src 'self' 'unsafe-inline'` for two inline scripts. `img-src https:` and `media-src https:` have no use because all media is same-origin. There is no base-uri or form-action. X-XSS-Protection: 1; mode=block is obsolete.
- **Root cause:** Inline scripts in setup.blade.php and timeline.blade.php without nonces.
- **Existing protections:** No HTML injection found: Blade escaping, Js::from with hex flags, React text nodes.
- **Prerequisites:** A future HTML injection.
- **Evidence:** CSP string printed by D/AuditDTest.php; SecurityHeaders.php:32.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static; the CSP value was printed by a throw-away test.
- **Impact:** Defence in depth only. With an injection, the CSP would not block inline script or image-based data exfiltration.
- **Affected scope:** All installs.
- **Related instances:** None
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-693](https://cwe.mitre.org/data/definitions/693.html) (accessed 2026-12-04)
- **Recommended remediation:** Use nonces: `Vite::useCspNonce()` in a middleware, `nonce="{{ Vite::cspNonce() }}"` on the two inline scripts, and `script-src 'self' 'nonce-...'`. Drop `https:` from img-src and media-src. Add `base-uri 'none'; form-action 'self'; frame-ancestors 'none'`.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Octane resets the nonce with FlushVite. The hls.js worker uses blob:, which stays allowed.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Web timeline: Only the two Blade views change; resources/web needs no change (Vite adds the nonce to its tags). Server owners: None. Must ship together: no.
- **Estimated effort:** S: Middleware, two views and a test.
- **Remediation dependencies:** None
- **Acceptance criteria:** /timeline and /setup work with the new CSP.; script-src contains no 'unsafe-inline'.
- **Required regression tests:** Extend WebApiReadOnlyTest::test_csp_allows_workers_from_self_and_blob to assert no 'unsafe-inline' in script-src and a nonce that matches the inline script.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-028: Logs can hold exception messages with SQL bindings, and user text can forge log lines

- **Finding ID:** SEC-028
- **Title:** Logs can hold exception messages with SQL bindings, and user text can forge log lines
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: hash exposure needs a rare database error, and forged lines only mislead a reader. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** kinlore-api logging of exceptions (MomentController, MomentService, SyncService, LineFormatter)
- **Affected endpoints:** POST /api/v1/moments (R-35); PUT /api/v1/moments/{moment} (R-37); DELETE /api/v1/moments/{moment} (R-38); POST /api/v1/sync/push (R-48)
- **Affected identities:** Someone who reads logs or a backup of storage/logs; Signed-in member (forged log lines)
- **Affected files:** `kinlore-api/app/Http/Controllers/Api/MomentController.php` lines 99, 124, 137; `kinlore-api/app/Services/MomentService.php` lines 193; `kinlore-api/app/Services/SyncService.php` lines 186; `kinlore-api/vendor/laravel/framework/src/Illuminate/Log/LogManager.php` lines 526; `kinlore-api/vendor/laravel/framework/src/Illuminate/Database/QueryException.php`
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-532; CWE-117. OWASP API 2023: None. OWASP Top 10 2021: A09:2021. ASVS 4.0.3: V7.3.1.
- **Description:** QueryException messages include every binding. Laravel's default handler logs unhandled exceptions, so a failing users INSERT or UPDATE would log the bcrypt hash. Messages are concatenated into the log string, and the formatter allows inline line breaks, so newlines in user text start fake log lines.
- **Root cause:** `Log::error('Moment creation failed: '.$e->getMessage())` and LogManager.php:526 `new LineFormatter(null, $this->dateFormat, true, true, true)`.
- **Existing protections:** Email is lowercased and checked before insert, so the unique-violation path that would log a hash is closed. #[SensitiveParameter] on auth methods. LOG_LEVEL warning.
- **Prerequisites:** A database error during a users write (only a database outage mid-request was found), or a member who puts newlines in a title or description.
- **Evidence:** MomentController.php:99 `Log::error('Moment creation failed: '.$e->getMessage());`; LogManager.php:526.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: No reliable trigger for a users-table QueryException was found.
- **Impact:** Low. Hash exposure only on rare database errors. Log forgery only misleads a reader.
- **Affected scope:** All installs.
- **Related instances:** SEC-016: no security event log.
- **Documentation references:** [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [OWASP ASVS 4.0.3](https://github.com/OWASP/ASVS/tree/v4.0.3) (accessed 2026-12-04); [CWE-532](https://cwe.mitre.org/data/definitions/532.html) (accessed 2026-12-04); [CWE-117](https://cwe.mitre.org/data/definitions/117.html) (accessed 2026-12-04)
- **Recommended remediation:** Pass the exception in context (`Log::error('Moment creation failed', ['exception' => $e])`) and keep user data out of message strings.
- **Alternative remediation:** Enable binding masking for QueryException where the framework supports it.
- **Implementation considerations:** Apply the same pattern to every Log:: call that concatenates an exception message.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Server-side only. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** S: Five log calls and one test.
- **Remediation dependencies:** None
- **Acceptance criteria:** A forced QueryException on a users insert logs no `$2y$` string.
- **Required regression tests:** Unit test that triggers a QueryException on User::create and asserts the log has no hash.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-029: Container and service hardening gaps: root supervisor, no capability drop, unauthenticated internal Redis and SeaweedFS, plain HTTP on all interfaces by default

- **Finding ID:** SEC-029
- **Title:** Container and service hardening gaps: root supervisor, no capability drop, unauthenticated internal Redis and SeaweedFS, plain HTTP on all interfaces by default
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: each item needs prior code execution, SSRF, a container on the same network, or a LAN position; no concrete path from outside was found. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** Docker image and compose stack; host-install systemd units
- **Affected endpoints:** N/A: deployment configuration, no single endpoint
- **Affected identities:** Someone who already runs code in the api container or can make it send requests (SSRF); Another container on kinlore-network; A device on the LAN that sniffs plain-HTTP traffic
- **Affected files:** `kinlore-api/docker/supervisord.conf` lines 3; `kinlore-api/docker/entrypoint.sh` lines 104; `kinlore-api/Dockerfile` lines 18, 44; `docker-compose.yml` lines 42, 53, 75, 101-106, 154; `deploy/bare-metal/kinlore-queue.service`; `deploy/bare-metal/kinlore-queue-default.service`
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-250; CWE-306; CWE-319. OWASP API 2023: API8:2023. OWASP Top 10 2021: A05:2021. ASVS 4.0.3: None.
- **Description:** supervisord and the entrypoint run as root. Compose sets no cap_drop, no no-new-privileges and no read_only. SeaweedFS master, volume and filer HTTP ports have no auth inside the network, and Redis has no password. The API port is published on 0.0.0.0 with plain HTTP by default. git and composer stay in the final image. systemd units have no NoNewPrivileges, ProtectSystem or PrivateTmp.
- **Root cause:** Defaults favour simplicity.
- **Existing protections:** PHP, ffmpeg and queue workers run as www-data. No internal port is published. The S3 API needs the generated keys. App code is owned by root. The FrankenPHP admin API is off.
- **Prerequisites:** Prior code execution or SSRF in the api container, or a position on the Docker network or LAN.
- **Evidence:** supervisord.conf:3 `user=root`; docker-compose.yml:154 `REDIS_PASSWORD: null`; master/volume/filer bind 0.0.0.0 inside the network with no auth flags.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static; the stack was not started. The root `chown -R` in the entrypoint was checked: symlinks are not followed.
- **Impact:** If any SSRF or code execution appears, the filer and volume HTTP APIs give read and write access to all family media without the S3 keys, and Redis allows clearing rate-limit counters.
- **Affected scope:** Docker installs; host installs for the systemd items.
- **Related instances:** SEC-013: ffmpeg without a protocol whitelist is the most likely SSRF path.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-250](https://cwe.mitre.org/data/definitions/250.html) (accessed 2026-12-04); [CWE-306](https://cwe.mitre.org/data/definitions/306.html) (accessed 2026-12-04); [CWE-319](https://cwe.mitre.org/data/definitions/319.html) (accessed 2026-12-04)
- **Recommended remediation:** Compose: `security_opt: [no-new-privileges:true]`, `cap_drop: [ALL]` with `cap_add: [NET_BIND_SERVICE, CHOWN, SETUID, SETGID]` for api, cap_drop ALL for the others. Redis `--requirepass` from env. SeaweedFS JWT signing (security.toml jwt.signing.key) or a separate internal network for master and volume. Drop git from the final image. systemd: `NoNewPrivileges=yes ProtectSystem=strict ReadWritePaths=...`.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** The tests.yml docker job must stay green. Generate the Redis password in the entrypoint to avoid a new owner setting.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Web timeline: None. Server owners: A Redis password would be a new owner env var unless the entrypoint generates it. Must ship together: no.
- **Estimated effort:** L: Several services, image and unit changes, each checked on a live stack.
- **Remediation dependencies:** A live Docker stack to check each change.
- **Acceptance criteria:** `docker inspect` shows no-new-privileges and dropped capabilities.; redis-cli without a password is refused.; The stack still passes the tests.yml docker job.
- **Required regression tests:** tests.yml docker job stays green.; A check that `redis-cli ping` without auth fails.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-030: Supply-chain pinning: floating base image tags, GitHub Actions by tag, no CI permissions block, git npm dependency without integrity hash

- **Finding ID:** SEC-030
- **Title:** Supply-chain pinning: floating base image tags, GitHub Actions by tag, no CI permissions block, git npm dependency without integrity hash
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: it needs an upstream compromise (image tag, action tag or the justified-rows repository). This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** High
- **Status:** OPEN
- **Affected component:** Dockerfile, docker-compose.yml, GitHub Actions workflows, kinlore-api npm dependencies
- **Affected endpoints:** N/A: build and CI supply chain
- **Affected identities:** Compromised upstream image tag or action tag; Hijacked GitHub repository of justified-rows
- **Affected files:** `kinlore-api/Dockerfile` lines 2, 13, 44; `docker-compose.yml` lines 11, 191; `.github/workflows/tests.yml` lines 22, 23, 39, 40, 62, 107; `.github/workflows/docs.yml` lines 28, 31, 40, 57; `kinlore-api/package.json`; `kinlore-api/package-lock.json`
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-1357; CWE-829. OWASP API 2023: None. OWASP Top 10 2021: A08:2021; A06:2021. ASVS 4.0.3: None.
- **Description:** No image is pinned by digest. Actions are pinned by tag, not SHA. tests.yml has no permissions block. justified-rows comes from git+ssh at a commit, with no integrity hash.
- **Root cause:** Tags instead of digests and SHAs.
- **Existing protections:** Lockfiles are committed. justified-rows is pinned to a commit and owned by the maintainer. tests.yml uses pull_request (fork PRs get a read-only token, no secrets). docs.yml uses least privilege. SeaweedFS has a fixed tag.
- **Prerequisites:** An upstream compromise.
- **Evidence:** Dockerfile:2 node:22-trixie-slim, :44 composer:2; docker-compose.yml:11 postgres:18-alpine, :191 redis:8.10-alpine; package-lock resolved git+ssh ...#543c8510e5ce.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static reading.
- **Impact:** An upstream compromise lands in owners' images at the next build.
- **Affected scope:** Every image build and CI run.
- **Related instances:** SEC-007 and SEC-012: dependency hygiene.
- **Documentation references:** [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-1357](https://cwe.mitre.org/data/definitions/1357.html) (accessed 2026-12-04); [CWE-829](https://cwe.mitre.org/data/definitions/829.html) (accessed 2026-12-04)
- **Recommended remediation:** Pin base images by digest (with Renovate or Dependabot to bump them). Pin third-party actions (at least shivammathur/setup-php) by SHA. Add `permissions: contents: read` to tests.yml.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** Digest pins need an update bot, or images stop getting security updates.
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Owners build the same way. Web timeline: None. Server owners: None. Must ship together: no.
- **Estimated effort:** M: Several files plus an update bot configuration.
- **Remediation dependencies:** None
- **Acceptance criteria:** Every FROM and image line has @sha256:.; Every uses: line has a 40-character SHA.; tests.yml has a permissions block.
- **Required regression tests:** CI stays green.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

### SEC-031: Secret handling details: seeded admin password stays in the container environment, SETUP_TOKEN has no minimum length, old default passwords

- **Finding ID:** SEC-031
- **Title:** Secret handling details: seeded admin password stays in the container environment, SETUP_TOKEN has no minimum length, old default passwords
- **Classification:** Hardening
- **Severity:** N/A
- **CVSS version:** N/A
- **CVSS score:** N/A
- **CVSS vector:** N/A
- **CVSS rationale:** Not scored. Hardening item: each item needs host access, an owner-chosen weak value, or an install older than commit 4605252. This audit gives CVSS scores only to confirmed vulnerabilities.
- **Remediation priority:** P4
- **Confidence:** Medium
- **Status:** OPEN
- **Affected component:** Deployment secrets (docker-compose.yml, AuthService setup token)
- **Affected endpoints:** GET /setup (R-55); POST /setup (R-56)
- **Affected identities:** Anyone with docker inspect or www-data access (seeded password); Anonymous client during the setup window (short SETUP_TOKEN); Owners who installed before commit 4605252
- **Affected files:** `docker-compose.yml` lines 74, 165; `kinlore-api/app/Services/AuthService.php` lines 106-110, 126, 173-180
- **Evidence commit:** 0901aa7
- **Standards mapping:** CWE: CWE-1188; CWE-521. OWASP API 2023: API8:2023. OWASP Top 10 2021: A05:2021; A07:2021. ASVS 4.0.3: None.
- **Description:** Four items. (1) SEED_USER_PASSWORD stays in the api container environment, readable by every www-data process and by docker inspect. (2) An owner-set SETUP_TOKEN has no minimum length; the 32-character check applies only to the generated file token. (3) The s3.json substitution with sed breaks on keys that contain |, & or " (availability, not exposure). (4) Owners from before commit 4605252 (2026-11-24) ran with old compose defaults for DB_PASSWORD and the S3 keys; Postgres keeps the old password in its volume.
- **Root cause:** Secrets passed through the environment and used as given, without length checks or rotation guidance.
- **Existing protections:** The seeder is skipped once a user exists. The generated setup token has 40 random characters, a 0600 file and hash_equals. Services are not published. The docs recommend `openssl rand -hex 32`.
- **Prerequisites:** Host or container access (item 1); an owner who sets a short SETUP_TOKEN (item 2); an old install (item 4).
- **Evidence:** docker-compose.yml:165 SEED_USER_PASSWORD; AuthService.php:108-110 uses SETUP_TOKEN as given versus the generated 40-character token; docker-compose.yml:74 sed substitution.
- **Validation:** Method: static. Reproduced: no. Independently verified: no (workstream auditor only). Limitations: Static reading. Workstream A rejected item (1) because reading the container environment already needs Docker or root access; workstream E kept it as hardening.
- **Impact:** A short SETUP_TOKEN could be guessed during the setup window and give the admin account to the attacker (more so with SEC-004). Old default passwords stay in use on upgraded installs.
- **Affected scope:** Docker installs.
- **Related instances:** SEC-004: per-IP limit bypass makes a short SETUP_TOKEN easier to guess.
- **Documentation references:** [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) (accessed 2026-12-04); [OWASP Top 10 2021](https://owasp.org/Top10/) (accessed 2026-12-04); [CWE-1188](https://cwe.mitre.org/data/definitions/1188.html) (accessed 2026-12-04); [CWE-521](https://cwe.mitre.org/data/definitions/521.html) (accessed 2026-12-04)
- **Recommended remediation:** Refuse a SETUP_TOKEN shorter than 32 characters (or fall back to the generated token and log a warning). Document clearing SEED_USER_PASSWORD after the first start. Add a release note that tells owners from before commit 4605252 to rotate DB_PASSWORD and the S3 keys.
- **Alternative remediation:** None recorded.
- **Implementation considerations:** A SETUP_TOKEN length check can stop a start for an owner with a short token (only before the first admin exists).
- **Client impact (mobile app / web timeline / server owners / must ship together):** Mobile app: None. Web timeline: None. Server owners: A SETUP_TOKEN length check can stop a start for an owner with a short token (only before the first admin). Owners from before commit 4605252 must rotate DB_PASSWORD and the S3 keys. Must ship together: no.
- **Estimated effort:** S: One check, documentation and a release note.
- **Remediation dependencies:** None
- **Acceptance criteria:** SETUP_TOKEN=short makes setup refuse or use the generated token.; The release notes tell old installs to rotate.
- **Required regression tests:** A WebSetupTest case for a short SETUP_TOKEN.
- **Tracking metadata:** Discovered 2026-12-04; updated 2026-12-04; assignee: none; remediation branch: none; remediation commit: none; remediation verification: NOT_VERIFIED; risk acceptance: none; status history: null -> OPEN on 2026-12-04 (Found in baseline audit).

## Remediation roadmap

Priorities come from DECISIONS.md. Within a priority, do the items in the order listed.

### P0 (fix now)

None. The audit found no critical or high confirmed vulnerability, and no finding needs an emergency fix.

### P1 (next release)

- SEC-004: rate-limit trust of forwarded addresses and IPv6 keys. Validate on a real Linux Docker host first (infrastructure access needed). Fix together with SEC-018, because both need one limiter key helper in AppServiceProvider. Server owners behind a proxy on another LAN machine must set TRUSTED_PROXIES; the release notes must say so.

### P2

- SEC-001: removed member's export link. One fail-closed condition. Fix together with SEC-024 (P4); both share the root cause "removal does not revoke links".
- SEC-005: 520 MB body and no read timeout on every route. Needs a live Docker/FrankenPHP stack to validate. Shares the sync row limit with SEC-011; ship them together.
- SEC-006: image pixel limit. Check the GD build in the Docker image first.
- SEC-008: needs a product decision by the owner. Option A (recommended) is a documentation fix. Option B changes three mobile files and must ship with the mobile app.

### P3

- SEC-002: one credential check with a dummy hash at the configured cost on both sign-in paths.
- SEC-003: scope the failed-video replacement to the same user.
- SEC-007: update laravel/framework to 13.44.1 or later and symfony/* to 8.1.12 or later. Combine with SEC-012 (remove the unused resend package) in one composer change.
- SEC-009 and SEC-015: HSTS and the Secure cookie default. Both protect against an on-path attacker; ship together.
- SEC-010: admin-transfer race.
- SEC-011: sync push row limit (with SEC-005).
- SEC-012: unused resend webhook route (with SEC-007).
- SEC-013: ffmpeg protocol and format whitelist. Related to SEC-029 (internal services without auth are the SSRF targets).
- SEC-014: non-superuser database role.
- SEC-016: security event log.

### P4

- SEC-017 to SEC-031 (see the index). Group them by shared root cause:
  - SEC-018 with SEC-004 (limiter keys).
  - SEC-024 with SEC-001 (removal does not revoke links).
  - SEC-030 with SEC-012 and SEC-007 (dependency hygiene).
  - SEC-029 with SEC-013 (container isolation).
  - SEC-031 with SEC-004 (short SETUP_TOKEN plus limit bypass).
  - SEC-016 with SEC-028 (logging).

### Shared root causes

| Root cause | Findings |
|---|---|
| Rate-limiter key design (trusted forwarded address, full IPv6 address, per-email key) | SEC-004, SEC-018 |
| Request and row limits | SEC-005, SEC-011 |
| Removal does not revoke links | SEC-001, SEC-024 |
| Dependency hygiene | SEC-007, SEC-012, SEC-030 |
| Container isolation for media processing | SEC-013, SEC-029 |
| Logging | SEC-016, SEC-028 |

### Changes that need a product decision

- SEC-008: keep the creator rule (option A) or remove creator rights on demotion (option B).
- SEC-018: the alternative (accept and document the lockout) is a risk acceptance; only a human can accept it.

### Changes that need infrastructure access or a live stack to validate

- SEC-004: source address seen by the container on a real Linux Docker host (LAN, port-forwarded internet, IPv6, Docker Desktop, rootless).
- SEC-005: slow-body and large-JSON tests on a local Docker instance.
- SEC-006: GD build in the Docker image.
- SEC-029: each container hardening change must pass the tests.yml docker job.

### Changes that must ship with the mobile app

- SEC-008 option B: kinlore-mobile src/screens/settings/ChildrenScreen.tsx, src/screens/settings/EditChildScreen.tsx, src/hooks/useCanEditMoment.ts.
- SEC-011 (and the row limit in SEC-005): only if the limit is below a real offline backlog; then kinlore-mobile src/services/SyncService.ts pushLocalChanges must batch. A generous limit avoids this.
- SEC-025: only if a quota is added; the status must be a non-retried 4xx for kinlore-mobile/src/services/uploadFailure.ts.
- SEC-017: the app must show the 422 field message for the password maximum length.

### Changes that affect server owners

- SEC-004: set TRUSTED_PROXIES when the proxy is on another LAN machine.
- SEC-005: host installs must update their nginx or Caddy file.
- SEC-029: a Redis password would be a new env var unless the entrypoint generates it.
- SEC-031: a SETUP_TOKEN length check can stop a start for a short token; old installs must rotate DB_PASSWORD and the S3 keys.

