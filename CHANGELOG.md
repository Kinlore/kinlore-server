# Changelog

All notable changes to this project are listed in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The version numbers are explained in "Project status" in the [README](README.md).

## [Unreleased]

### Changed

- The setup page asks for **First name** and **Last name** instead of one name, and the optional family name field is now **Friendly name**. It fills in with "<first> <last> Family" as the admin types, and the admin can change it to anything. It is saved as the family name, which the app shows as the server's name.
- The API runs on FrankenPHP (official image `dunglas/frankenphp`, PHP 8.5) in worker mode through Laravel Octane, in place of Caddy and PHP-FPM. Laravel boots once per PHP thread, not once per request, so requests are faster. The host ports do not change (28461, 28462). The internal health check in the container moved from port 8080 to 28463. The host install uses the FrankenPHP package, and nginx now sits in front of FrankenPHP. See [Updating](docs/self-hosting/updating.md#from-1-5-to-1-6).
- `/api` accepts Bearer tokens only. Sanctum's cookie mode is off, so a browser session cannot sign in or write there.
- The list of milestones and the milestone images have one shared source: `kinlore-api/resources/milestones/` (`milestones.json` and one `<id>.png` per milestone). It moved from `database/seeders/milestones.json`. The seeder, the web timeline and the mobile app all use it.
- The build needs Node.js 20.19 or newer for the web timeline: in the Docker build stage, and on a host install for the install and each update. The final Docker image has no Node.js.

### Added

- **Read-only web timeline.** Every member (admin, partner and family) can see the family timeline in a web browser at `/login` and `/timeline`, with the email and password of the app. The web shows the same timeline as the app: several children, the type and "Liked by me" filters, the age label, look-back, the full-screen viewer with zoom and video, and the comments (read only). Nobody can upload, edit, delete, like or comment on the web. A moment has its own link, `/timeline?m=<id>`. A session lasts 2 hours without use, or 30 days with "Keep me signed in". The texts are in English, through translation files. See [Web timeline](docs/app/web-timeline.md).
  - **Download original** on the web, for photos and videos. It follows the download permission.
  - Read-only data routes under `/web/api/v1` with a browser session: GET only, a test fails on any other method. See section 12 of [API rules](docs/reference/api.md).
  - The web sign-in shares the limit of the app's sign-in: 5 tries per minute per network address.
  - A web session ends when the member's password changes or the member is removed.
- `php artisan kinlore:end-web-sessions <email>` (or `--all`) signs a member, or every member, out of the web timeline in every browser. The app's sign-ins stay. See [Commands](docs/reference/commands.md).
- `GET /v1/moments` accepts `kid_ids=a,b,c`: the moments of several children in one request, at most 100. `kid_id` still works.
- Downloads of original files can resume, on `/api` and `/web/api`: `file/original` supports HTTP range requests (`Accept-Ranges`, `ETag`, `Last-Modified`, `206`, `416`, `If-Range`). Several ranges in one request give the whole file. `?download=1` sends the file as an attachment with its original name.
- The web pages (home, setup, invitation, sign-in and timeline) have the Kinlore icon as their favicon.
- The server uses the time zone of its host for the family's calendar day: "today", ages, look-back, the `from` and `to` filters, the birth date limit, export names, log times and the web timeline. Docker mounts the host's `/etc/localtime` (Linux and macOS); `TZ` sets the zone on Windows or to choose another one. The database stays in UTC. `php artisan about --only=kinlore` shows the zone. See [Configuration](docs/self-hosting/configuration.md#time-zone).
- `KINLORE_WEB_TIMELINE` turns the web timeline on (the default) or off. With `false`, `/login`, `/timeline` and `/web/api` answer 404. See [Configuration](docs/self-hosting/configuration.md#web-timeline).
- After the first-admin setup, the server signs the admin in and opens the web timeline. The page "Your admin account is ready" is gone; the home page keeps the steps to connect the app. With `KINLORE_WEB_TIMELINE=false`, setup ends on the home page.
- `KINLORE_PHP_THREADS` (default 20): the most PHP threads at once. Each upload holds one. It replaces the 20 PHP-FPM workers. Set `4` on a machine with 1 or 2 GB of memory.
- Every moment in the REST payload and in the sync pull has `width` and `height`: the pixel size of the photo or video as it is shown, after the EXIF orientation of a photo and the rotation of a video. They are `null` for story, milestone and growth moments and for a video that is still processing. The app can lay out the timeline before an image loads.
- `php artisan kinlore:media-dimensions` fills `width` and `height` of older photos and videos. Run it once after this update. An older photo gets the size of its 1200-pixel preview, so the ratio is exact but the size can be smaller than the original. It skips and counts files it cannot read, and `--dry-run` changes nothing. Phones get the sizes at their next sync. See [Updating](docs/self-hosting/updating.md#from-1-5-to-1-6).
- `POST /auth/login` and `POST /auth/register` accept an optional `device_name` (up to 60 characters). It is the session `name` in `GET /auth/sessions`, so the app can show each signed-in device. Without it the name stays `mobile-app`. `POST /auth/refresh` keeps the name.

### Removed

- `SANCTUM_STATEFUL_DOMAINS` is no longer set in `docker-compose.yml`. It has no effect.
- `GET /v1/moments/{moment}/file-status`. It was a debugging route that no app used, and it showed internal storage paths.

### Fixed

- Sign-in is also limited to 10 tries per minute per email address, in addition to 5 per network address. Where the server trusts a proxy header (`TRUSTED_PROXIES`), a client could send a new address on each try and so guess passwords without a limit.
- The same photo or video sent twice at the same moment (for example a retry while the first upload is still saving) now gives one moment, not two. The second request waits for the first. After 30 seconds it gets `503` "This file is already uploading" with `Retry-After: 30`, and the app tries again.
- Host install: `TRUSTED_PROXIES` in `kinlore-api/.env` was ignored, and the server always trusted all private networks. The setting now works. See the upgrade notes.
- The server no longer registers two unused routes for signed file links (`/storage/{path}`, and `/kinlore/{path}` on a host install).
- A failed HDR video conversion is now detected by the exit code of ffmpeg, and its output is logged.
- Thumbnails, medium images and video segments are read from storage in one call instead of three.
- Docker: a configuration cache in the build folder (`kinlore-api/bootstrap/cache/config.php`) is no longer copied into the image, and every start removes an old cache before it reads the environment. An old cache could keep an old `APP_URL` through `git pull` and a rebuild. The server prints its public address at start.
- Invitation links, the invite page and the setup address no longer use a placeholder `APP_URL`. When `APP_URL` is empty, `localhost`, `127.0.0.1`, `::1`, `0.0.0.0` or a host under `example.com`, `example.org` or `example.net`, the server uses the address of the request. A real `APP_URL` is still used as before.
- `POST /v1/invitations` returns `public_url_configured` (bool), so the app can tell the admin to set `APP_URL`. `GET /health/detailed` has a `public_url` check, and `php artisan kinlore:setup-token` prints a warning.
- `openapi.yaml` describes `device_name`, the session `name`, `public_url_configured` in `POST /v1/invitations` and the `public_url` check of `GET /health/detailed`.

### Upgrade notes

- **Docker and host install:** after the update, run `php artisan kinlore:media-dimensions` once. It fills the size of the photos and videos that you already have. See [Updating](docs/self-hosting/updating.md#from-1-5-to-1-6).
- **Docker:** nothing to do; the certificates stay. If you mounted `fpm-small.conf`, remove the mount and set `KINLORE_PHP_THREADS=4` instead.
- **Host install:** `TRUSTED_PROXIES` in `kinlore-api/.env` now works. With `TRUSTED_PROXIES=127.0.0.1` from `env.example`, the server trusts only a reverse proxy on the same machine. If your proxy runs on another machine, set its address before the update, or links start with `http://`. See [Trusted proxies](docs/self-hosting/https-and-reverse-proxy.md#trusted-proxies).
- **Host install:** remove PHP 8.5 from the old package source and Caddy, then install FrankenPHP and set it up. See [Updating](docs/self-hosting/updating.md#from-1-5-to-1-6).
- **Host install:** install Node.js (`sudo apt install -y nodejs npm`, version 20.19 or newer), and run `sudo npm ci && sudo npm run build` in `kinlore-api` at each update, before the `artisan` cache commands. See [Updating](docs/self-hosting/updating.md#from-1-5-to-1-6).

## [1.5.1] - 2026-11-26

Use this release with version 1.2.0 or newer of the mobile app. The update needs no manual step.

### Fixed

- Look-back "then and now" uses only photos with a photo date (`exif_date`) taken on or after the child's birth day. Before, a pregnancy photo, or a scan with only an upload date, could be the "then" photo. A child with no birth date gets no pair.

## [1.5.0] - 2026-11-25

Use this release with version 1.2.0 or newer of the mobile app. The update needs no manual step.

### Added

- The server keeps one copy of each photo or video per child. An upload of a file that the child already has (the same bytes, by MD5 hash, from any member or phone) returns the existing moment with `200`. A deleted moment does not count.

## [1.4.0] - 2026-11-25

Use this release with version 1.2.0 or newer of the mobile app. Docker installs: read the upgrade notes before you update.

### Changed

- Docker: the default host ports are 28461 for HTTP and 28462 for HTTPS, also with `deploy/docker/reverse-proxy.yml` (was 8080 there). They no longer clash with a web server on the host. Built-in HTTPS sets `APP_PORT=80` and `APP_SSL_PORT=443`, because the certificate needs these ports.

### Upgrade notes

- **Docker, built-in HTTPS (`KINLORE_DOMAIN`):** add `APP_PORT=80` and `APP_SSL_PORT=443` to `.env` before you update, or the server moves to ports 28461 and 28462.
- **Docker, plain HTTP without `APP_PORT` in `.env`:** the server moves from port 80 to port 28461. Change the address in the app and in `APP_URL`, or set `APP_PORT=80`.
- **Docker, `deploy/docker/reverse-proxy.yml` without `APP_PORT`:** the server moves from `127.0.0.1:8080` to `127.0.0.1:28461`. Change the address in your proxy configuration, or set `APP_PORT=8080`.

## [1.3.0] - 2026-11-25

Use this release with version 1.2.0 or newer of the mobile app. The update needs no manual step.

### Added

- `deploy/docker/reverse-proxy.yml`: run the server behind a reverse proxy on the same machine. The server listens on `127.0.0.1:8080`, the Docker network has a fixed address, and the proxy at `172.31.250.1` is trusted. Turn it on with `COMPOSE_FILE` in `.env` (see [HTTPS and reverse proxy](https://kinlore.github.io/kinlore-server/self-hosting/https-and-reverse-proxy)).
- `deploy/docker/bind-mounts.yml`: keep all service data in one folder, `DATA_LOCATION` (default `/srv/data/kinlore`), in place of Docker volumes. The guide shows how to move an existing install (see [Data locations](https://kinlore.github.io/kinlore-server/self-hosting/data-locations)).
- CI starts the Docker stack with both files and runs the smoke test.

### Changed

- The self-hosting guides are shorter: a five-step Docker Compose install, one table of environment variables per group, and ready configurations for Caddy, nginx and Traefik.
- `.env.example` no longer sets `APP_PORT=80`. The default stays port 80.

### Fixed

- The API container starts on an empty storage folder: it makes the storage folders it needs.

## [1.2.0] - 2026-11-25

Use this release with version 1.2.0 or newer of the mobile app.

### Added

- A family name: the friendly name of the server. The admin sets it on the setup page (optional; the default is the admin's full name and "Family", for example "Anna Example Family") and changes it with `PUT /v1/family`. Members get it as `family_name` with every sync pull, and invitations show it in place of `APP_NAME`. Public pages and endpoints do not show it. The new migration adds the `settings` table.

### Upgrade notes

- **Docker:** PostgreSQL and Redis are no longer published on the host. If a tool on the host uses them, add the ports again in a `docker-compose.override.yml` (see [Reach a database or storage port from the host](https://kinlore.github.io/kinlore-server/self-hosting/docker#reach-a-database-or-storage-port-from-the-host)). The settings `DB_PORT`, `REDIS_FORWARD_PORT` and `BIND_ADDRESS` in the root `.env` have no effect any more.
- **Host install:** copy the new `kinlore-queue-default.service` and the changed `kinlore-queue.service` and `kinlore-backup.sh` (see [Updating](https://kinlore.github.io/kinlore-server/self-hosting/updating#from-1-1-to-1-2)). Exports now have their own worker.
- **Setup of a new server:** the setup page always asks for a setup token. Without `SETUP_TOKEN`, get it with `php artisan kinlore:setup-token` or from the Docker log.
- **Database:** two migrations run with the update. One adds the `settings` table. One fills the edit time of memories made before 1.1.0.

### Security

- Setup of a new server always needs a setup token, so a stranger cannot claim a server that is already online. Without `SETUP_TOKEN`, the server makes a random token. The new command `kinlore:setup-token` prints it, and the Docker container prints it in its log.
- Sign-up no longer shows whether an email address belongs to a member, unless the request has a valid invitation.
- Sign-in takes the same time for a known and an unknown email address.
- A sign-in token stops working after 90 days without use.
- `setup_url` comes from `APP_URL`, not from the request's host name.
- Sync push checks each row like the REST API: IDs, text lengths, the milestone and the color.

### Changed

- GIF, WebP and M4V files are accepted. Before, the request check allowed them and the upload then failed.
- Videos and exports have separate workers, so a long export does not delay videos.
- Each sign-in, sign-up, invitation and setup limit has its own counter. Before, they shared one per network address.
- Docker: logs rotate (daily application log, 10 MB container logs), and the API container stops with the error after two minutes when it cannot reach the database.
- SQLite (host install) uses WAL mode and a 5-second lock timeout.
- The host backup keeps replaced and deleted files for 30 days in `old/`, and writes the database copy in one step.
- The Docker guide has backup and restore commands.

### Fixed

- A failed write to the media storage fails the upload. Before, the server answered "created" with no original stored.
- An export fails when an original cannot be read. Before, it ended as "ready" without that file.
- A seeded admin (`SEED_USER_EMAIL`) with capital letters in the email can sign in, and `kinlore:reset-password` finds the address in any case.
- A like on a memory made before 1.1.0 no longer turns another member's offline edit into a conflict.
- Sync conflicts: a repeated create of an existing row is checked like an update, an edit in the same second as the pull counts, and two pushes at once cannot both pass the check.
- A failed video is not counted as uploaded, so the app sends it again, and the new upload replaces the failed one.
- Deleting a failed video removes all its files. Deleting a memory removes the row first and the files after.
- The same file uploaded twice (a retry after a lost answer) gives one memory, not two.
- An upload that fails after the original is stored leaves no row and no files behind. HEIC temp files are always removed.
- A photo date with a time zone offset is stored in UTC, the same as through sync.
- Two "make admin" requests at once cannot leave two admins.

### Removed

- Unused policy methods for restore and permanent delete.

## [1.1.0] - 2026-11-24

Use this release with version 1.1.0 or newer of the mobile app.

### Upgrade notes

- **Docker:** add `SEAWEEDFS_KEY` and `SEAWEEDFS_SECRET` to `.env` before you start the new version. See [Updating](https://kinlore.github.io/kinlore-server/self-hosting/updating#from-1-0-to-1-1).
- **Host install:** install `libheif-examples`, copy the PHP settings files again, and remove two timeout lines from the Caddy file. With S3 storage, set `SEAWEEDFS_KEY` and `SEAWEEDFS_SECRET` in `kinlore-api/.env`. See [Updating](https://kinlore.github.io/kinlore-server/self-hosting/updating#from-1-0-to-1-1).
- **Database:** one migration runs with the update. It adds the columns for sync conflicts, removes likes that were stored twice, and drops the empty milestone `category` column.
- **Other API clients:** moment and sync data no longer contain `photo_url`, `medium_url`, `thumbnail_url` and `hls_url`. Use `/file/{type}` and `/playback`. Milestones have no `category`, and `/api/health/detailed` needs an admin sign-in.

### Security

- Moment payloads no longer contain signed links to the stored files. On an install without Docker these links let a member without the download permission fetch every original. The app uses the checked `/file/*` endpoints.
- `/api/health/detailed` is for the admin only.
- SeaweedFS has no default keys: `SEAWEEDFS_KEY` and `SEAWEEDFS_SECRET` are required, and its S3 port is no longer published on the host.
- The queue worker, which runs FFmpeg on uploaded videos, runs as `www-data`, not as root.
- The seeder creates the first admin only when the server has no user, so a removed account does not come back at the next start.
- The bare-metal backup writes its files for the owner only.

### Fixed

- A video without a thumbnail or medium image yet (still processing, or failed) now answers 404 "File not found" for those files, not 400 "Invalid file type".
- HEIC and HEIF photos (the iPhone default) get their thumbnail and medium image. The original file is kept as it was uploaded. The image has `libheif-tools`; bare-metal installs need `libheif-examples`.
- A photo that fails processing no longer leaves its original and a media record behind. A failed video no longer leaves its full copy on the disk.
- A photo or video moment sent without a file gives 422, not 500.
- Sync push rejects an edit with `conflict` when another member edited the moment or child after the phone's last pull. Likes, comments and the member's own edits do not count. The new migration adds the columns for this. A server failure gives `error` (the phone retries), not `invalid`.
- Growth values pushed through sync have the same limits as in the REST API.
- A birth date of "today" is accepted in time zones ahead of the server.
- Email addresses are compared without case at sign-in, registration, setup and invitation.
- A like sent twice counts once.
- Removing a member updates the like and comment counts on the phones.
- The first and latest moment of a child are right on PostgreSQL, where empty dates sort first.
- Milestones are listed in life-stage order.
- The storage health check fails when the storage does not answer.
- Export: a file copied short fails the export, media files are stored without compression, and partial ZIP files and temp files of a killed export are removed.
- Caddy no longer cuts uploads and downloads after 30 minutes.
- PHP-FPM has 20 workers instead of 5 (Docker image and the new `deploy/bare-metal/php-fpm-kinlore.conf`), so long uploads do not block the API, and 1 GB of memory for large photos.
- A redeploy waits up to one hour for a running video or export job.
- HDR videos are tone-mapped at 720p with a faster preset, so long 4K clips finish in time.
- `VIDEO_QUALITY_VARIANTS` works with cached config.

### Removed

- The milestone `category` field, its filter and `group_by=category`. No milestone had a category.
- Unused code: the `uploads` rate limiter, unused helpers in `User` and `InteractionService`, the `inspire` command, the welcome page, and the `VIDEO_MAX_SIZE_MB` and `VIDEO_PROCESSING_TIMEOUT` settings.

## [1.0.0] - 2026-11-23

First release.

### Added

- One family per deployment. The owner creates the admin account in a web browser at `/setup`, optionally protected by a setup token. Other members join with an invitation link.
- Roles `admin`, `partner` and `family`, with per-member permissions to add content, comment, like and download.
- Children with a date of birth, a due date, or both.
- Moments of five types: photo, video, story, milestone (from 83 predefined milestones) and growth record.
- Thumbnails and medium-size images for photos and videos, and background conversion of videos to HLS streams with signed playback links.
- Likes and comments.
- Look-back: "on this day" and "then and now".
- Offline sync for the mobile app, with paged pulls.
- Full ZIP export of all memories for the admin.
- Member management for the admin, and a `kinlore:reset-password` command for the server owner.
- Docker Compose stack with PostgreSQL, SeaweedFS, Redis and Caddy with optional built-in HTTPS.
- Guide and configuration files for an install directly on a Linux host, with SQLite and the local disk.
- OpenAPI description of the API.

[Unreleased]: https://github.com/Kinlore/kinlore-server/compare/v1.5.1...HEAD
[1.5.1]: https://github.com/Kinlore/kinlore-server/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/Kinlore/kinlore-server/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/Kinlore/kinlore-server/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/Kinlore/kinlore-server/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/Kinlore/kinlore-server/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/Kinlore/kinlore-server/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Kinlore/kinlore-server/releases/tag/v1.0.0
