# Threat model

Kinlore server at commit 0901aa7 (branch security/comprehensive-api-audit). Built from the coordinator decisions and the notes of workstreams A to E. Sensitive internal material: do not publish.

## 1. Product shape

- One family per server. There are no tenants, no superadmin, no payments.
- The admin installs the server at home or on a small VPS. Family members use the mobile app (kinlore-mobile) and an optional read-only web timeline.
- Multi-tenant threat actors (another tenant, a platform superadmin) are not applicable. Tenant isolation is not a boundary here.

## 2. Architecture

### Processes (Docker install)

| Process | Runs as | Role | Evidence |
|---|---|---|---|
| supervisord and entrypoint | root | Starts the other processes, prints the setup token while no user exists | kinlore-api/docker/supervisord.conf:3, kinlore-api/docker/entrypoint.sh |
| FrankenPHP (Caddy) in Laravel Octane worker mode | www-data | Serves HTTP/HTTPS, runs the Laravel API, the Blade pages and the built React web timeline | kinlore-api/docker/Caddyfile, config/octane.php |
| Queue worker `default` | www-data | Export ZIP builds (BuildExportJob) | kinlore-api/docker/supervisord.conf |
| Queue worker `video-processing` | www-data | Video transcoding to HLS with ffmpeg and ffprobe (ProcessVideoJob) | kinlore-api/docker/supervisord.conf |
| PostgreSQL 18 | postgres image | Database; the app connects as the image's initial superuser (SEC-014) | docker-compose.yml:11, 17-20 |
| Redis 8.10 | redis image | Cache, locks and rate-limit counters; no password (SEC-029) | docker-compose.yml:154, 191 |
| SeaweedFS 4.55 (master, volume, filer, S3) | seaweedfs image | Media storage through the S3 API with keys from .env; master, volume and filer HTTP ports have no auth (SEC-029) | docker-compose.yml:38-75, kinlore-api/docker/s3.json |

A host install uses the same Laravel app with FrankenPHP or nginx, SQLite (or PostgreSQL) and the local disk, and systemd units for the queues (deploy/bare-metal/).

### Entry points

- 66 HTTP routes (ENDPOINTS.md). Public: setup, sign-in, registration with an invitation, invitation check, invite page, health, `/up`, `/sanctum/csrf-cookie`, and the unused package route `/resend/webhook` (SEC-012).
- Signed-link routes without authentication: export download (24 h) and HLS playlist and segments (6 h).
- Published ports: only the api service, 28461/tcp and 28462/tcp+udp on `${APP_BIND_ADDRESS:-0.0.0.0}` (docker-compose.yml:101-106). No database, Redis or SeaweedFS port is published.
- Operator entry points: artisan commands (kinlore:reset-password, kinlore:setup-token, kinlore:end-web-sessions and others), docker compose environment, .env.
- CI: GitHub Actions workflows tests.yml and docs.yml (pull_request trigger only).

### Authentication mechanisms

1. Sanctum personal access tokens (opaque, sha256 stored) on `/api/*`, sent in the Authorization header. 90-day idle rule. Used by the mobile app. `config/sanctum.php` has `guard => []`, so a session cookie never authenticates `/api`.
2. The Laravel session guard `web` on `/timeline` and `/web/api/v1/*` (GET only), with CSRF on the three web POST routes, AuthenticateSession and EnsureWebSessionCurrent. Optional 30-day remember cookie. A Sanctum token never authenticates `/web/api`.

There is no JWT, OAuth, OIDC or MFA. There is no self-service password reset or email verification; the admin sets passwords.

### Roles and permissions

| Role | Rights |
|---|---|
| admin (exactly one) | Everything: members, invitations, exports, family name, detailed health, all content |
| partner | Any kid and moment, create kids, all content permissions. No members, invitations, exports, family name or comment deletion |
| family | View everything. Permissions per member: add_content, like, comment, download. Edit or delete own moments and own comments; also kids they created and those kids' moments (SEC-008) |

Gate `admin` reads the role of the user loaded per request (AppServiceProvider.php:35). `view` and `viewAny` are always true because all members see all content by design.

### Trust boundaries

| Boundary | What crosses it | Controls |
|---|---|---|
| Internet to reverse proxy or Caddy | HTTP/HTTPS requests | Caddy automatic HTTPS (no HSTS, SEC-009); no body limit or timeout (SEC-005) |
| Reverse proxy to FrankenPHP | Forwarded headers | TRUSTED_PROXIES; the Docker default trusts every private range (SEC-004) |
| FrankenPHP to Laravel | Request | Middleware per route: auth, CSRF, throttle, signed |
| API to storage (SeaweedFS S3, local disk) | Media files | S3 keys from env; paths built by the server |
| API to database and Redis | Queries, locks, counters | Parameterized SQL; internal network only |
| Worker to ffmpeg, ffprobe, heif-dec | Untrusted media files | Argument arrays; no protocol or format whitelist (SEC-013) |
| Phone app and browser clients to API | Tokens, cookies, uploads | Sanctum tokens; session cookies with HttpOnly and SameSite=Lax; Secure follows APP_URL (SEC-015) |
| CI and package registries to image | Dependencies, base images, actions | Lockfiles; tags instead of digests (SEC-030) |

## 3. Data flows

1. Setup: GET/POST /setup with the setup token (file token or SETUP_TOKEN) creates the first admin and a web session. The token file is deleted afterwards.
2. Invitation: the admin creates an invitation (48-character token, 1 to 30 days); the invitee opens /invite/{token} or the app, then POST /api/auth/register creates the member and a token.
3. Sign-in: POST /api/auth/login returns a Sanctum token; POST /login starts a web session.
4. Upload: POST /api/v1/moments (up to 500 MB) stores the original under `media/{kid}/{uuid}/original.{ext}`, makes previews with GD (photos) or queues ProcessVideoJob (videos, ffmpeg to HLS).
5. Viewing: the app pulls moments with POST /api/v1/sync/pull and reads files from /api/v1/moments/{moment}/file/{type}; videos play through a 6-hour signed HLS link.
6. Export: the admin starts an export; BuildExportJob writes a ZIP of all originals and JSON; GET /api/v1/exports returns a 24-hour signed download link.
7. Removal: the admin deletes a member; tokens and the user row are deleted, kids move to the admin. Signed links issued earlier are not revoked (SEC-001, SEC-024).

## 4. Sensitive assets

| Asset | Where | Notes |
|---|---|---|
| Family photos and videos, originals with embedded EXIF including GPS location | SeaweedFS or local disk; export ZIPs | Originals need the `download` permission; medium, thumbnail and HLS do not, by design |
| Location, camera, device asset id, original file name | Moment payloads | Visible to all members by design |
| Member emails | users table | Shown only in own /auth/me and the admin member list |
| Password hashes (bcrypt) | users table | Could appear in logs on a rare database error (SEC-028) |
| Sanctum tokens, remember tokens, session files | personal_access_tokens, users, storage | Tokens stored as sha256; session holds an HMAC of the password |
| Invitation tokens | invitations table | Stored in clear text (SEC-019) |
| APP_KEY | .env, bootstrap/cache/config.php | Signs links and cookies; readable by www-data, so also by ffmpeg (SEC-013) |
| Database password and SeaweedFS S3 keys | .env, container environment | Old installs may still use old defaults (SEC-031) |
| Setup token | storage file (0600) or SETUP_TOKEN | No minimum length for SETUP_TOKEN (SEC-031) |

## 5. Threat actors

| Actor | Can reach | Must not cross | Related findings |
|---|---|---|---|
| Anonymous internet client | Public routes, signed-link routes (without a valid signature), any POST body before routing | Sign-in without valid credentials; learning which emails exist; exhausting server threads or memory | SEC-002, SEC-004, SEC-005, SEC-012, SEC-018 |
| Anonymous device on the home network | Same as internet client, plus a private source address that the Docker default trusts | Choosing its own rate-limit key; reading plain-HTTP traffic of others | SEC-004, SEC-029 |
| Family member (role family) | All content read; writes within own permissions; own tokens | Editing or deleting others' content without permission; exhausting resources | SEC-003, SEC-006, SEC-008, SEC-011, SEC-021, SEC-025 |
| Partner | All content and kids | Member management, invitations, exports, family name | No finding for this boundary (Rejected list in COVERAGE.md) |
| Admin | Everything in the app | Leaving the server without an admin; access after losing the role | SEC-010 |
| Removed member | Nothing through tokens or sessions | Using links issued before removal | SEC-001, SEC-024 |
| Holder of a leaked signed link | One export ZIP (24 h) or one video (6 h) | Other files or moments; use after expiry | SEC-001, SEC-024 |
| Malicious website visited by a member | Cross-site requests with the member's cookies (SameSite=Lax) | Reading /web/api data; CSRF on web POST routes; framing pages | No finding (CORS, CSRF, X-Frame-Options checked) |
| Network attacker on plain HTTP | Plain-HTTP traffic; can strip the first http visit | Capturing passwords or cookies | SEC-009, SEC-015, SEC-029 |
| Malicious upload file | GD, heif-dec, ffmpeg, ffprobe in the API container | Memory exhaustion; SSRF to internal services; secrets in bootstrap/cache | SEC-006, SEC-013, SEC-023, SEC-029 |
| Compromised dependency or CI | Image build, runtime code | Landing unreviewed code in owners' images | SEC-007, SEC-030 |

Not applicable here: another tenant and a platform superadmin, because there is one family per server.
