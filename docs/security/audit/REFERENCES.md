# References

Kinlore server at commit 0901aa7, audit date 2026-12-04. All references accessed 2026-12-04. Sensitive internal material: do not publish.

## Installed versions

From workstream E (composer.lock, package-lock.json, Dockerfile, docker-compose.yml, and a local image build).

| Component | Where | Version | Pinned how |
|---|---|---|---|
| PHP requirement | kinlore-api/composer.json:13 | ^8.5 | constraint |
| PHP in image | dunglas/frankenphp:1-php8.5-trixie (local copy pulled 2026-12-03) | 8.5.13 | floating tag `1-php8.5-trixie` |
| FrankenPHP / Caddy | same image, `frankenphp version` in a local build | v1.14.1 / Caddy v2.11.9 | floating major tag |
| laravel/framework | composer.lock | v13.43.0 | lock |
| laravel/octane | composer.lock | v2.26.0 | lock |
| laravel/sanctum | composer.lock | v4.5.0 | lock |
| laravel/tinker | composer.lock | v3.2.0 | lock |
| aws/aws-sdk-php | composer.lock | 3.407.1 | lock |
| league/flysystem / -aws-s3-v3 / -local | composer.lock | 3.36.0 / 3.35.3 / 3.35.3 | lock |
| guzzlehttp/guzzle / psr7 / promises | composer.lock | 8.6.0 / 3.6.0 / 3.2.0 | lock |
| pbmedia/laravel-ffmpeg / php-ffmpeg/php-ffmpeg | composer.lock | 8.10.0 / v1.5.0 | lock |
| intervention/image / image-laravel / gif | composer.lock | 4.4.1 / 4.1.1 / 5.0.2 | lock (GD driver) |
| resend/resend-laravel / resend-php | composer.lock | v1.7.0 / v1.19.0 | lock (no code sends mail) |
| predis/predis | composer.lock | v3.7.1 | lock |
| monolog/monolog | composer.lock | 3.13.0 | lock |
| symfony/http-kernel, http-foundation, routing, console, process, cache, finder | composer.lock | v8.1.11 | lock |
| symfony/mailer, mime, error-handler, var-dumper | composer.lock | v8.1.10 | lock |
| ffmpeg (image) | Debian trixie package | 7.1.5-0+deb13u1 | apt, unpinned |
| libheif (heif-dec) | Debian trixie | 1.23.6-2~deb13u1 | apt, unpinned |
| react / react-dom | kinlore-api/package-lock.json | 19.3.1 | lock |
| hls.js | kinlore-api/package-lock.json | 1.7.4 | lock |
| vite / esbuild / rollup (build only) | kinlore-api/package-lock.json | 7.3.8 / 0.28.2 / 4.69.3 | lock, dev |
| justified-rows | kinlore-api/package-lock.json | 0.1.1, git+ssh commit 543c8510e5ce | git dependency, no integrity hash |
| vitepress / vite / esbuild (docs) | docs/package-lock.json | 1.6.4 / 5.4.21 / 0.21.5 | lock, dev only |
| node build stage | kinlore-api/Dockerfile:2 | node:22-trixie-slim | floating tag |
| composer binary | kinlore-api/Dockerfile:44 | composer:2 | floating tag |
| PostgreSQL | docker-compose.yml:11 | postgres:18-alpine | floating minor |
| Redis | docker-compose.yml:191 | redis:8.10-alpine | floating patch |
| SeaweedFS | docker-compose.yml:38, 49, 62 | chrislusf/seaweedfs:4.55 | fixed tag, no digest |

No image is pinned by digest.

## Standards

| Standard | Version | URL | Use |
|---|---|---|---|
| OWASP API Security Top 10 | 2023 | https://owasp.org/API-Security/editions/2023/en/0x11-t10/ | `owaspApiIds` (for example API4:2023) |
| OWASP Top 10 | 2021 | https://owasp.org/Top10/ | `owaspTop10Ids` (for example A01:2021) |
| OWASP ASVS | 4.0.3 | https://github.com/OWASP/ASVS/tree/v4.0.3 | `asvsIds`, only where the mapping is certain; partial table in COVERAGE.md. Not a certification. |
| CWE | current list | https://cwe.mitre.org/data/definitions/<n>.html | `cweIds`, taken from the workstream notes |
| CVSS | v4.0 | https://www.first.org/cvss/v4.0/specification-document | Scores for the 3 confirmed findings |

CVSS scores were computed with the Python `cvss` library, version 3.6 (CVSS4 class). The library was checked against FIRST's reference vector `CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N`, which gives 9.3. Needs-validation and hardening findings are not scored.

Advisory identifiers (CVE, GHSA, PKSA) are listed in TEST_RESULTS.md as composer audit and npm audit reported them. The inputs contain no advisory URLs, so none are linked here.

## Vendor source used as version-exact documentation

Where behaviour depended on a framework or package, the auditors read the installed vendor source at the locked version instead of online documentation. Paths are relative to `kinlore-api/`.

| File | Used for |
|---|---|
| vendor/laravel/framework/src/Illuminate/Auth/SessionGuard.php (433-459, 503-512, 571-597, 630-636, 656-662) | Web sign-in path, session migration on login, remember cookie, password HMAC (SEC-002) |
| vendor/laravel/framework/src/Illuminate/Support/Timebox.php; vendor/laravel/framework/src/Illuminate/Auth/AuthManager.php:134 | 200 ms Timebox (SEC-002) |
| vendor/laravel/framework/src/Illuminate/Hashing/BcryptHasher.php (42, 58-59); vendor/laravel/framework/config/hashing.php (32, 52); vendor/laravel/framework/src/Illuminate/Hashing/Argon2IdHasher.php (25-26) | bcrypt cost, 72-byte limit, verify behaviour (SEC-002, SEC-017) |
| vendor/laravel/framework/src/Illuminate/Routing/Middleware/ThrottleRequests.php (134, 155-166) | Limiter keys and counting (SEC-004, SEC-018) |
| vendor/laravel/framework/src/Illuminate/Http/Middleware/TrustProxies.php (22-27) | Forwarded headers (SEC-004) |
| vendor/laravel/framework/src/Illuminate/Http/Request.php (554-557) | JSON decode during capture (SEC-005) |
| vendor/laravel/framework/src/Illuminate/Validation/Concerns/ValidatesAttributes.php (524, 1352, 1399, 1446, 1493, 1769-1783, 1816-1828, 1983, 2968-2988) | Exponent guard (SEC-007); mimes check (upload rejected suspicions) |
| vendor/laravel/framework/src/Illuminate/Validation/Factory.php:74; Validator.php (679-689) | Unvalidated array keys dropped |
| vendor/laravel/framework/src/Illuminate/Foundation/Configuration/Middleware.php (547-561); ApplicationBuilder.php (165-166, 220-221) | `web` group with CSRF; statefulApi not used; /up route |
| vendor/laravel/framework/src/Illuminate/Foundation/Http/HealthCheck.php:18 | /up handler |
| vendor/laravel/framework/src/Illuminate/Session/Middleware/AuthenticateSession.php | Password HMAC check on each request |
| vendor/laravel/framework/src/Illuminate/Cookie/CookieServiceProvider.php (19-21) | Cookie defaults |
| vendor/laravel/framework/src/Illuminate/Cache/CacheServiceProvider.php:36 | Limiter store |
| vendor/laravel/framework/src/Illuminate/Queue/Worker.php (1134-1135) | SIGKILL on job timeout (SEC-025) |
| vendor/laravel/framework/src/Illuminate/Log/LogManager.php:526; vendor/laravel/framework/src/Illuminate/Database/QueryException.php | Log formatter and bindings in messages (SEC-028) |
| vendor/laravel/framework/src/Illuminate/Support/Js.php (26-32, 140) | Escaping in the timeline contract |
| vendor/laravel/sanctum/src/HasApiTokens.php (60-90); Guard.php; SanctumServiceProvider.php (70-76, 112); Http/Controllers/CsrfCookieController.php:17 | Token format, guard loop, last_used_at, CSRF cookie route |
| vendor/laravel/octane/src/Concerns/ProvidesDefaultConfigurationOptions.php (10-21) | State flush between requests |
| vendor/symfony/http-foundation/Request.php (1287-1289) | Method override to GET ignored |
| vendor/resend/resend-laravel/src/ResendServiceProvider.php (70-83); routes/web.php:5; src/Http/Controllers/WebhookController.php (53-82); config/resend.php | Package webhook route (SEC-012) |
| vendor/league/flysystem-aws-s3-v3/AwsS3V3Adapter.php (156-159); vendor/league/mime-type-detection/src/FinfoMimeTypeDetector.php (54-64) | S3 Content-Type from path extension (SEC-023) |
| vendor/composer/installed.json:2445 | Sanctum version |

## Documentation questions left open

- Exact remaining code path of CVE-2026-142610 in Laravel 13.43.0 (the auditors did not find it; SEC-007).
- Caddy v2.11.9 default read and header timeouts (SEC-005).
- How FrankenPHP sets REMOTE_ADDR when Caddy `trusted_proxies` is set (SEC-004).
- Whether PHP `max_input_time` counts wall time or CPU time on Linux (SEC-005).
- Whether ffmpeg 7.1.5 from Debian trixie keeps nested-reference demuxer paths closed by default (SEC-013).
- Whether the GD in the FrankenPHP image is the bundled build (SEC-006).
- The postgres image's POSTGRES_USER role attributes, taken from the image documentation and not verified in a container (SEC-014).

## Dependency advisory links

These links come from the output of `composer audit --locked --format=json`, run on 2026-12-04 (exit code 4). They belong to SEC-007.

| Package | Installed | Advisory | CVE | Affected range in this major | Link |
|---|---|---|---|---|---|
| laravel/framework | v13.43.0 | PKSA-7567-ypy7-f3yn | CVE-2026-142610 | >=13.0.0,<13.44.1 | https://github.com/advisories/GHSA-c25c-x5r7-2v5m |
| symfony/http-kernel | v8.1.11 | PKSA-k1tg-4k6j-w4xf | CVE-2026-133743 | >=8.1.0,<8.1.12 | https://symfony.com/cve-2026-133743 |
| symfony/routing | v8.1.11 | PKSA-pbtx-4qgh-mmkh | CVE-2026-133746 | >=8.1.0,<8.1.12 | https://symfony.com/cve-2026-133746 |
| symfony/routing | v8.1.11 | PKSA-2vy6-qchn-f13r | CVE-2026-133754 | >=8.1.0,<8.1.12 | https://symfony.com/cve-2026-133754 |
| symfony/mailer | v8.1.10 | PKSA-vqxj-j8fm-1q3k | CVE-2026-133751 | >=8.1.0,<8.1.12 | https://symfony.com/cve-2026-133751 |
| symfony/mailer | v8.1.10 | PKSA-9r8k-3vgs-8f3v | CVE-2026-133755 | >=8.1.0,<8.1.12 | https://symfony.com/cve-2026-133755 |

The links were taken from the tool output. They were not opened during the audit.
