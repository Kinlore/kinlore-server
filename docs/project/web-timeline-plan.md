# Web timeline: action plan

This page is the work plan for a read-only web timeline on each Kinlore server. A family member signs in with their server account in a web browser. They see the same timeline as in the mobile app, and they can download original photos and videos. Nobody can upload or change anything on the web.

The plan is approved and built on the branch `feat/web-timeline`. Phases 0 to 6 are done; the tracking tables below show what stays open.

## Progress

| Phase | Goal | Status | Owner | Done on |
|---|---|---|---|---|
| 0 | Decisions and checks before the build | Done | | 2026-12-03 |
| 1 | Server: sign-in, read-only URLs, filters, download | Done | opus-builder, plan owner (1.14) | 2026-12-03 |
| 2 | Web code: ported rules, theme, build | Done | opus-builder | 2026-12-03 |
| 3 | Web screens: header, child picker, filters, grid, age pill, look-back | Done | opus-builder | 2026-12-03 |
| 4 | Viewer: photos, videos, details, download, moment links | Done | opus-builder | 2026-12-03 |
| 5 | Packaging: Docker, host install, smoke test, CI | Done | plan owner | 2026-12-03 |
| 6 | Documentation | Done | opus-builder | 2026-12-03 |
| 7 | Final check and release | Done: pull request #7 | plan owner | 2026-12-03 |
| M | Mobile app: milestones from the shared file (repository `kinlore-mobile`) | Done: Kinlore/kinlore-mobile#5 | plan owner | 2026-12-03 |

Status values: `Not started`, `In progress`, `Blocked`, `In review`, `Done`. Write a blocker in [Open issues](#open-issues).

## Decisions

D1–D8 were approved on 2026-12-03. D9–D16 were decided on 2026-12-03, after the first review of the plan.

| # | Decision | Reason |
|---|---|---|
| D1 | The web is strictly read-only. There is no upload, edit, delete, like or comment. The web shows comments, but nobody can add one there. | The request: "read-only, no one can upload". |
| D2 | The web has one new feature: **Download original** for photos and videos. It follows the existing `download` permission. | The request. The server already checks the permission for `file/original`. |
| D3 | Sign-in uses a browser session cookie (the `web` guard), not Bearer tokens and not Sanctum's cookie mode. | An `<img>` tag cannot send a Bearer header. Sanctum's cookie mode needs `SANCTUM_STATEFUL_DOMAINS`, which Docker sets to `localhost` today. |
| D4 | The web reads data through its own URLs under `/web/api`. They reuse the existing controllers, with GET routes only. | Read-only by construction: a write route does not exist there. The mobile API under `/api` stays as it is. |
| D5 | Each server serves its own web timeline. Only the accounts of that server can sign in. There is no public access and no switch between servers. | The request: "authenticated on servers only". Switching servers stays in the app. |
| D6 | Stack: React 19, TypeScript, Vite and Tailwind 4, in `kinlore-api/resources/web`. Libraries: `hls.js`, `luxon`, `justified-rows`. | It is the same language as the app, so the app's rules port over directly. Vite and Tailwind are already in `kinlore-api/package.json`. |
| D7 | A session lasts 2 hours. With "Keep me signed in", it lasts 30 days. | Approved recommendation. |
| D8 | The addresses are `/login` and `/timeline`. A moment has its own link: `/timeline?m=<id>`. | Approved recommendation. |
| D9 | Every member can use the web: admin, partner and family. | Every member can see the same timeline in the app. |
| D10 | A member can sign in and sign out on the web. Web sessions do not show in the app's list of signed-in devices. For now, the admin ends web sessions with a command (task 1.12). | Accepted for the first version. It works with every session driver, also with the files that Docker uses. |
| D11 | Downloads of originals can resume (HTTP range requests), in the web and in the mobile API. | A broken download of a large video must not start again from zero. |
| D12 | Node is part of the build: in the Docker build stage and on a host install. | No release image is published now, so each server builds its own web files. |
| D13 | The web sign-in shares the sign-in limit of the app: 5 tries per minute per IP address. | It guards against password guessing. Normal use rarely reaches it. |
| D14 | One shared milestone source: `kinlore-api/resources/milestones/` holds `milestones.json` and one image per milestone. The server seeder, the web and the mobile app all use it. A change happens only there, and the app copies the file and the images. | Today the list and the images live in two repositories and can drift apart. |
| D15 | Look-back and all "today" dates use the browser's date for now. All date code goes through one helper, so the family time zone can later come from the server or from an admin setting. | Approved. The switch must be one change in one place. |
| D16 | The web is in English, but every text goes through a translation library from the start: `i18next` with `react-i18next` in the web, and Laravel's `__()` in the Blade pages. | Adding a language later must not need a sweep through all the code. |
| D17 | The web pages use the Kinlore icon as their favicon: the timeline, the sign-in page, and the existing home, setup and invite pages. The source is `assets/brand/kinlore-logo.svg`. | Decided on 2026-12-03. Today `public/favicon.ico` is an empty file, so the pages have no icon. |
| D18 | After the first admin is set up on `/setup`, the server signs the admin in to the web and opens `/timeline`. The "setup finished" page goes away; the home page `/` keeps the steps to connect the app. | Decided on 2026-12-03, during the build. |
| D19 | `KINLORE_WEB_TIMELINE` turns the web timeline on or off, for Docker and host installs. The default is on. Off: `/login`, `/timeline` and `/web/api` answer 404, the home page hides its link, and setup ends on the home page. | Decided on 2026-12-03, during the build. The check runs per request, because the Docker image caches the routes at build time. |
| D20 | The family time zone is the host's zone (the switch that D15 prepared). Docker mounts the host's `/etc/localtime` at `/etc/host-localtime` (Linux and macOS); `TZ` sets it on Windows or overrides it; a host install reads `/etc/localtime`. The database stays in UTC. Ages, look-back, the date filters, the birth date limit, export names, log times and the web timeline (`time.mode` `server`) use it. | Decided on 2026-12-03, after the web build. Not over `/etc/localtime` in the container: the image has a link there, and Docker would write over its target. |

## Checks done before the build

- [x] **`justified-rows` works in a browser.** Checked on 2026-12-03:
  - Version 0.1.1 has no imports and uses no React Native, Node or browser globals. Its `dist` is plain CommonJS with type definitions.
  - The browser test bundled it with esbuild (`--platform=browser`), 5.4 KB, and ran it in headless Chrome with the mobile settings: gap 2, at most 4 per row, target height `min(300, width / 2)`.
  - Result: every item was placed, no row had more than 4 items, and each full row filled the width.
  - The web uses the same dependency as the app: `github:elyess/justified-rows#v0.1.1`.
- [x] **The server already has what the web needs**, apart from the items of phase 1:
  - The moment list with type, liked and date filters: `GET /api/v1/moments`, page by page, at most 100 per page.
  - The image files `thumbnail`, `medium` and `original`, without the per-minute limit.
  - Signed HLS links from `GET /api/v1/moments/{id}/playback`, valid 6 hours, so the player needs no header.
  - Look-back, comments, and `auth/me` with the role and permissions.
  - The `download` permission check on `original` (`ServeMomentFileRequest`).
  - The `users.remember_token` column and the `sessions` table already exist.
- [x] **Inventory of the mobile timeline**, from `kinlore-mobile` at commit `8cef6db`. It is the source for the parity list below. The app has no test files.

## Parity list: mobile timeline to web

Every row must be true on the web before phase 7. The "Mobile source" column names the file in `kinlore-mobile/src` to port or to copy the behaviour from.

| Feature | Web behaviour | Mobile source | Done |
|---|---|---|---|
| Grid | Justified rows: gap 2 px, at most 4 per row, target height `min(300, width / 2)`, aspect clamped to 0.5–2.5, row width = viewport width − 4. Tiles are cropped to fill, with square corners. | `components/timeline/timelineSections.ts` | [x] |
| Tile aspect | Photo and video: `width / height` of the moment, else 1. Story, growth and milestone cards: 3:4. | `timelineSections.ts`, `screens/TimelineScreen.tsx` | [x] |
| Month sections | Grouped by local calendar month, newest first, with the header "January 2025". With one child selected, the header adds the age range: oldest – newest. A month header never repeats. | `timelineSections.ts`, `timeline/TimelineSectionHeader.tsx` | [x] |
| Order | Display date newest first, then id. The display date is `exif_date`, else `created_at`. A milestone sorts by its calendar day at local midnight. | `utils/date.ts` (`momentDateMs`) | [x] |
| Photo tile | The thumbnail. | `timeline/TimelineItems.tsx` | [x] |
| Video tile | The thumbnail, plus a pill: ▶ and the duration ("1:05"), or "Processing", or "Could not process". | `TimelineItems.tsx` | [x] |
| Milestone tile | A card with a gold frame, the milestone art (else a trophy icon) and the title. | `TimelineItems.tsx`, `data/milestones.ts`, `assets/milstones/` | [x] |
| Story tile | A book icon, the title (2 lines) and the description (3 or 5 lines). | `TimelineItems.tsx` | [x] |
| Growth tile | A ruler icon and "75 cm / 9.2 kg / 45 cm head". | `TimelineItems.tsx` | [x] |
| Counts | Likes and comments at the bottom right, when more than 0. The heart is filled when the user liked the moment. No like action. | `TimelineItems.tsx` | [x] |
| Child badge | With several children selected, a 20 px initial in the child's colour at the top right of each tile. | `TimelineItems.tsx` | [x] |
| Header | Up to 3 overlapping 44 px avatars. The title is "A", "A & B" or "N children". The subtitle is each child's long age, joined by " · ". | `components/AppHeader.tsx`, `kids/KidAvatar.tsx` | [x] |
| Avatar | The first letter, uppercase, in the child's colour. The text colour is the one of ink or paper that contrasts more. | `kids/KidAvatar.tsx`, `utils/color.ts` | [x] |
| Child picker | Single mode (radio) and "Select several" mode (checkboxes), with "Select all", "Clear" (back to the active child) and "Done (N selected)". The last child cannot be cleared. The active child is saved in `localStorage`. The multiple selection is not saved, as in the app. | `components/KidSwitcherModal.tsx`, `contexts/ActiveKidContext.tsx` | [x] |
| Default child | The saved child, else the first child. | `ActiveKidContext.tsx` | [x] |
| Filters | Chips: All, Photos, Videos, Stories, Milestones, Growth (one at a time), plus a "Liked by me" toggle. Not saved. | `components/timeline/FilterBar.tsx` | [x] |
| Age pill | It appears after 50 px of scrolling, and goes away only at the top. It uses the date of the first row that is at least 50 % visible: the newest item of the row; at the bottom, the oldest moment. One segment per shown child: a 24 px initial and the age. The text changes with a 100 ms animation. The pill does not catch clicks. | `components/FloatingAgeIndicator.tsx`, `TimelineScreen.tsx` | [x] |
| Age text | Compact: "newborn", "5d", "2m", "2m, 5d", "1y, 3m, 2d". Before the birth, with a due date: "N weeks pregnant", where N = floor((280 − days until due date) / 7), at least 0. Without a date: empty. Long form in the header: "1 year, 2 months". | `utils/date.ts` (`momentAgeLabel`, `kidAgeLabel`) | [x] |
| Look-back | Shown at the top only when no filter is active. "On this day · N year(s) ago" with the full date and a row of 72 px thumbnails (a text tile for a story). "Then and now · name" with two 3:4 medium images; the caption is the age when one child is shown, else the date. Filtered to the selected children. Hidden on error or when empty. A click opens the viewer on that row. "Today" comes from the family date helper (task 2.10), which uses the browser's date for now. | `components/LookbackCard.tsx` | [x] |
| Skeleton | A month header and 3 rows of a 2-column 3:4 grid, before the first data arrives. | `timeline/TimelineSkeleton.tsx` | [x] |
| Empty states | "No memories yet", with "When your family adds…" (no add hint on the web). With a filter: "Nothing here yet / No moments match this filter / Show all". | `TimelineScreen.tsx` | [x] |
| Refresh | A "Refresh" button and a reload when the tab comes back after more than 5 minutes. The web reads the server directly, so there is no sync. | `TimelineScreen.tsx` (pull to refresh) | [x] |
| Viewer layout | Full screen, always dark (`#0E0C0B`, text `#FDFBF8`). It opens over the timeline and moves through the same filtered list, or through the look-back row. | `components/moment/MomentViewerModal.tsx` | [x] |
| Viewer movement | Left and right arrow keys, swipe on touch screens, and buttons. Esc, the back button or a swipe down closes it. | `MomentViewerModal.tsx`, `viewerRules.ts` | [x] |
| Photo zoom | The medium image. Pinch or wheel up to 4×, double click or double tap to 2.5×, drag while zoomed. A click shows or hides the controls. | `ZoomableImage.tsx` | [x] |
| Video | Only the current page has a player. Each open asks for the playback link. It plays at once, with play/pause, a time bar, the times and mute. The poster is the medium image. States: "Processing your video… It will be ready in a few minutes.", "Could not process", and "Could not play this video" with "Try again". | `MomentVideoPlayer.tsx` | [x] |
| Story, growth, milestone pages | Paper-tone cards. | `MomentStoryCard`, `MomentGrowthCard`, `MomentMilestoneCard` | [x] |
| Viewer top bar | Back, the date, the child dot and name. No "…" menu (no edit, no delete). | `MomentChromeOverlay.tsx` | [x] |
| Viewer bottom bar | The caption (3 lines; a click opens the details), one age pill per shown child, "Added by name", the like count (no button), "N comments", Info, and **Download** (web only). | `MomentChromeOverlay.tsx` | [x] |
| Details panel | Child badge, date, "Added by", caption, growth summary, and the comments list: initials, name, text, relative time. States: loading, error with "Try again", empty. Nothing can be edited. No comment field. | `components/MomentDetailSheet.tsx` | [x] |
| Download (web only) | The button is shown for a photo or a video when `permissions.download` is true. It downloads `original` with its original file name. A broken download can resume. | none: new | [x] |
| Moment link (web only) | `/timeline?m=<id>` opens the viewer on that moment. The back button closes the viewer. | none: new | [x] |
| Texts | Every visible text comes from the translation files, in English. Dates and numbers use the language of the translation (`Intl` and Luxon). | none: new (D16) | [x] |
| Favicon (web only) | The Kinlore icon in the browser tab and on a phone's home screen. | `assets/brand/kinlore-logo.svg` (D17) | [x] |
| Theme | Light and dark follow the system. Primary `#D4664E` (dark `#E27C65`), background `#FAF7F2` (dark `#141210`), text `#241E1A`. Story, growth and milestone accent colours, the 12 child colours, spacing 4/8/16/24/32/48, radii and shadows. Nunito 400/600/700/800 from a local font package. | `styles/theme.ts`, `styles/unistyles.ts` | [x] |
| Accessibility | Every tile has a label. Every control works with the keyboard and has a visible focus. The viewer keeps the focus inside it while it is open. | `TimelineItems.tsx` | [x] |

Not ported, on purpose: upload, queued-upload placeholders, the upload status pill, double-tap like, like, comment, edit, delete, the "+" button, haptics, offline mode, and server switching.

## Phase 1: Server

Location: `kinlore-api`. Build with opus-builder at `high` effort, because this phase is about sign-in and security.

| # | Task | Files | Status |
|---|---|---|---|
| 1.1 | Sign-in page: `GET /login` and `POST /login`, in the style of the setup page. It uses the `web` guard (`Auth::attempt`), the existing `throttle:login` limit, a new session ID after sign-in, and a "Keep me signed in" box (30 days). After sign-in it goes to `/timeline` or to the page that was asked for. | `routes/web.php`, new `app/Http/Controllers/WebAuthController.php`, new `app/Http/Requests/Web/WebLoginRequest.php`, new `resources/views/login.blade.php` | [x] |
| 1.2 | Sign-out: `POST /logout`, with the CSRF token. It ends the session and goes to `/login`. | `routes/web.php`, `WebAuthController.php` | [x] |
| 1.3 | Read-only data URLs under `/web/api/v1`, with the middleware `web`, `auth:web`, `auth.session` and `throttle:api`. GET routes only: `auth/me`, `kids`, `moments`, `moments/{moment}`, `moments/{moment}/file/{type}` (without `throttle:api`, as in the mobile API), `moments/{moment}/playback`, `moments/{moment}/comments`, and `lookback`. They reuse the existing controllers and requests. Without a session they answer 401 in JSON. | new `routes/webapp.php`, registered in `bootstrap/app.php` | [x] |
| 1.4 | Several children in one request: `kid_ids=a,b,c` on the moment list. Each id must be a UUID of an existing child. The old `kid_id` keeps working. The mobile API gets the same parameter. | `app/Http/Requests/Api/IndexMomentRequest.php`, `app/Services/MomentService.php` (`getMomentsForUser`) | [x] |
| 1.5 | Download: `?download=1` on `file/original` sends `Content-Disposition: attachment`. The name is `original_filename`, cleaned of path parts, with a plain-ASCII fallback (`HeaderUtils::makeDisposition`). Without `?download=1`, nothing changes. | `app/Http/Controllers/Api/MomentController.php` (`serveFile`), `app/Http/Requests/Api/ServeMomentFileRequest.php` | [x] |
| 1.6 | Session end: `auth.session` (`AuthenticateSession`) ends a web session when the user's password changes, also after `php artisan kinlore:reset-password`. When a member is removed, the session ends because the user no longer exists. | the routes of 1.3, `app/Console/Commands/ResetPassword.php` if needed | [x] |
| 1.7 | Cookie and headers: the session cookie is `Secure` when `APP_URL` starts with `https://`, and `HttpOnly` and `SameSite=Lax` as now. Add `worker-src 'self' blob:` to the CSP for `hls.js`. | `config/session.php`, `app/Http/Middleware/SecurityHeaders.php` | [x] |
| 1.8 | Page shell: `GET /timeline` loads the Vite bundle with the `@vite` directive. It sends the CSRF token and the family name in the page. Without a session it goes to `/login`. | `routes/web.php`, new `resources/views/timeline.blade.php` | [x] |
| 1.9 | Home page: `/` gets a "View the timeline in your browser" link to `/login`. | `resources/views/home.blade.php` | [x] |
| 1.10 | OpenAPI: add `kid_ids`, `download`, the range headers and the 206 and 416 answers. `OpenApiRoutesTest` must still pass. | `kinlore-api/openapi.yaml` | [x] |
| 1.11 | **Resumable downloads (D11)** on `file/original`, for `/api` and `/web/api`. Send `Accept-Ranges: bytes`, an `ETag` (moment id, file size and `updated_at`) and `Last-Modified`. A single `Range: bytes=a-b`, `a-` or `-n` gives `206` with `Content-Range`. A range outside the file gives `416`. `If-Range` with an old `ETag` gives the whole file. Several ranges in one request give the whole file. Local disk: `fseek` on the stream. S3 storage: a `GetObject` with the `Range` header. | `MomentService::serveFile`, `MomentController::serveFile`, `FileStorageService` | [x] |
| 1.12 | **End web sessions from the command line (D10).** Add a column `users.web_session_version` (integer, default 0). Sign-in stores the value in the session. A middleware signs the user out when the stored value differs from the column. A new command, `php artisan kinlore:end-web-sessions {email} {--all}`, adds 1 to the value and changes the `remember_token`, so "Keep me signed in" cookies stop working too. The app's Bearer tokens do not change. | new migration, `app/Models/User.php`, new `app/Http/Middleware/EnsureWebSessionCurrent.php`, new `app/Console/Commands/EndWebSessions.php`, the routes of 1.3 | [x] |
| 1.14 | **Favicon (D17).** Make the icon set from `assets/brand/kinlore-logo.svg` once, and commit the results in `kinlore-api/public/`: `favicon.svg` (a copy of the SVG), `favicon.ico` (16 and 32 px; it replaces the empty file), and `apple-touch-icon.png` (180 px). Add the three `<link>` tags (`icon` SVG, `icon` ICO with `sizes="32x32"`, `apple-touch-icon`) to every page: `layouts/page.blade.php`, `invite.blade.php`, `login.blade.php` and `timeline.blade.php`. The plan owner does this task after the other phase 1 tasks, because it edits the same views. | `kinlore-api/public/`, `kinlore-api/resources/views/` | [x] |
| 1.15 | **Setup opens the timeline (D18).** `POST /setup` signs the new admin in with the `web` guard, starts a new session with the session version, as `POST /login` does, and redirects to `/timeline`. Remove `setup-done.blade.php`. Update the setup tests, the host-install test, `first-admin.md` and `api.md`. | `SetupController.php`, `tests/Feature/WebSetupTest.php`, `FamilyNameTest.php`, `scripts/test-bare-metal.sh`, `docs/self-hosting/first-admin.md`, `docs/reference/api.md` | [x] |
| 1.16 | **On/off setting (D19).** `config('app.web_timeline')` from `KINLORE_WEB_TIMELINE` (default `true`). A middleware answers 404 before the sign-in check, on the web pages and the `/web/api` group. The home page link and the end of setup follow the setting. Add the variable to `docker-compose.yml`, `.env.example`, `deploy/bare-metal/env.example`, `configuration.md` and `web-timeline.md`. | `config/app.php`, new `EnsureWebTimelineEnabled.php`, `routes/web.php`, `bootstrap/app.php`, `home.blade.php`, `SetupController.php` | [x] |
| 1.13 | **Shared milestone source (D14).** Move `database/seeders/milestones.json` to `resources/milestones/milestones.json`, and add the 83 images as `resources/milestones/images/<id>.png`, from `kinlore-mobile/assets/milstones/`. The JSON keeps its structure (`storyMilestones` → `stageKey`, `stageLabel`, `milestones`). The seeder reads the new path. | `database/seeders/MilestoneSeeder.php`, `resources/milestones/` | [x] |

Tests for phase 1 (PHPUnit, in `kinlore-api/tests/Feature`):

| # | Test | Status |
|---|---|---|
| T1.1 | **Read-only rule (must pass):** list every route whose URI starts with `web/api`. The test fails when one allows a method other than GET or HEAD. | [x] |
| T1.2 | **No writes with a session (must pass):** a signed-in browser session gets 401 or 405 on `POST /api/v1/moments`, `PUT` and `DELETE /api/v1/moments/{id}`, like, comment, and `POST /web/api/v1/moments`. | [x] |
| T1.3 | Sign-in: the right password signs in, a wrong password does not, the 6th try in one minute gets 429, sign-out works, and `/timeline` without a session goes to `/login`. | [x] |
| T1.4 | "Keep me signed in" sets a remember cookie. Without it, there is none. | [x] |
| T1.5 | A password reset ends the web session: the next request gets 401. | [x] |
| T1.6 | `kid_ids` with one child, two children, an unknown id (422), and a value that is not a UUID (422). `kid_id` still works. | [x] |
| T1.7 | Download: a family member without `download` gets 403 on `original`. With `download`, `?download=1` gives `attachment` with the UTF-8 name and an ASCII fallback. A name with `../` loses its path parts. | [x] |
| T1.8 | The web URLs give the same JSON as the mobile API for `moments`, `kids`, `lookback` and `comments`. | [x] |
| T1.9 | The CSP header holds `worker-src 'self' blob:`. | [x] |
| T1.10 | Ranges on the local disk and on S3 storage (with a fake S3 client): `bytes=0-99` gives 206 and 100 bytes, `bytes=-10` gives the last 10 bytes, `bytes=100-` gives the rest, a range past the end gives 416, an old `If-Range` gives 200 with the whole file, and two ranges give 200. The two parts together equal the file. The `download` permission still applies. | [x] |
| T1.11 | `kinlore:end-web-sessions` for one member: their next web request gets 401, their remember cookie no longer signs in, another member stays signed in, and their Bearer token still works. With `--all`: every web session ends. An unknown email gives an error. | [x] |
| T1.13 | Favicon: `GET /favicon.ico`, `/favicon.svg` and `/apple-touch-icon.png` answer 200 with a body that is not empty. `/`, `/setup`, `/login` and `/timeline` hold the three `<link>` tags. | [x] |
| T1.14 | Setup redirects to `/timeline`, the new admin is signed in on the `web` guard, the timeline page does not show the password, and the home page still shows the server address. | [x] |
| T1.15 | On/off setting: on by default; off gives 404 on every web address with and without a session (not a redirect to `/login`); off keeps the app API and the home page working, without the link; off ends setup on `/` without a web session. | [x] |
| T1.12 | Milestones: every id in `milestones.json` has an image, every image has an id, and the seeder fills all 83 milestones from the new path. | [x] |

Done means: all of T1.x pass, the full `php artisan test` passes, and `vendor/bin/pint --test` passes.

## Phase 2: Web code, rules and build

Location: `kinlore-api/resources/web`. Build with opus-builder at `medium` effort. This phase does not depend on phase 1.

| # | Task | Files | Status |
|---|---|---|---|
| 2.1 | Add the dependencies: `react`, `react-dom`, `typescript`, `@vitejs/plugin-react`, `hls.js`, `luxon`, `justified-rows` (`github:elyess/justified-rows#v0.1.1`), `@fontsource/nunito`, and `vitest`. Pin the versions in `package-lock.json`. | `kinlore-api/package.json`, `vite.config.js`, new `tsconfig.json` | [x] |
| 2.2 | Vite input `resources/web/main.tsx`. Remove the unused `resources/js/app.js`, `resources/js/bootstrap.js` and `resources/css/app.css` only if nothing uses them. | `vite.config.js` | [x] |
| 2.3 | Port the date and age rules: `momentDateMs`, `momentAgeLabel`, `kidAgeLabel`, the compact and long forms, pregnancy weeks, and child dates as UTC midnight. | new `resources/web/lib/date.ts`, from `kinlore-mobile/src/utils/date.ts` | [x] |
| 2.4 | Port the grid rules: the row settings and the month grouping with age ranges. | new `resources/web/lib/timelineSections.ts` | [x] |
| 2.5 | Port the child-selection rules: single and multiple modes, "Select all", "Clear", the last child, and the default child. | new `resources/web/lib/kidSelection.ts`, from `ActiveKidContext.tsx` and `KidSwitcherModal.tsx` | [x] |
| 2.6 | Port the theme: colours (light and dark), the 12 child colours, the contrast rule for the avatar text, spacing, radii, shadows and the type scale, as CSS variables and Tailwind theme values. | new `resources/web/theme.css`, from `styles/theme.ts`, `utils/color.ts` | [x] |
| 2.7 | API client: `fetch` with the cookie (`credentials: 'same-origin'`). A 401 goes to `/login`. Types for moments, kids, look-back, comments and `me`. | new `resources/web/api.ts`, types from `kinlore-mobile/src/types/api.ts` | [x] |
| 2.8 | Milestone images from the shared source (D14): import `resources/milestones/milestones.json` and the images directly, with no copy. The web build makes a 480 px WebP of each image (`vite-imagetools`), because the 83 PNG files are 50 MB. | `resources/web/lib/milestones.ts`, `vite.config.js` | [x] |
| 2.9 | **Translations (D16).** Add `i18next` and `react-i18next`. All web texts are in `resources/web/locales/en.json`, with keys by screen (`timeline.empty.title`, …). Plurals use the `_one` / `_other` keys of i18next. Dates and numbers take the language from i18next (Luxon `setLocale`, `Intl`). Add the ESLint rule `i18next/no-literal-string` for JSX, so a hard-coded text fails the check. The Blade pages (`/login`, `/timeline`) use `__()` with `lang/en/web.php`. | `resources/web/i18n.ts`, `resources/web/locales/en.json`, `eslint.config.js`, `lang/en/web.php` | [x] |
| 2.10 | **Family date helper (D15).** One module gives the family time zone and today's date: `familyZone()` and `familyToday()`. It reads a mode from the page: `browser` now; `server` (a zone that the server sends) and `admin` (a zone in a family setting) later. Month grouping, the look-back date, ages at a date and date texts all go through it. No other file calls `new Date()` or `DateTime.local()` for a family date. | `resources/web/lib/familyTime.ts`, `resources/views/timeline.blade.php` (sends the mode) | [x] |

Tests for phase 2 (Vitest, `npm test` in `kinlore-api`):

| # | Test | Status |
|---|---|---|
| T2.1 | The age labels: a table of inputs and expected texts, worked out by hand from `kinlore-mobile/src/utils/date.ts`. Include newborn, days only, months and days, years, before the birth with a due date, and no date. The app has no tests, so this table is the reference for both. | [x] |
| T2.2 | The month grouping: order, one header per month, the age range with one child, no range with several children, and a month across a change to or from summer time. | [x] |
| T2.3 | The child selection: "Select all", "Clear", and the last child that cannot be cleared. | [x] |
| T2.4 | `npm run build` passes, and `tsc --noEmit` reports no errors. | [x] |
| T2.5 | Translations: every key that the code uses exists in `en.json`, and `en.json` has no unused keys. The ESLint check passes, with no hard-coded text in JSX. | [x] |
| T2.6 | Family date helper: with the zone set to `Pacific/Auckland` and to `America/Los_Angeles`, at the same moment in time, `familyToday()`, the month keys and the look-back date differ as they must. This proves that a later switch of the zone needs no other change. | [x] |

## Phase 3: Web screens

Build with opus-builder at `medium` effort. This phase depends on phases 1 and 2. Use the rows of the [parity list](#parity-list-mobile-timeline-to-web) as the specification.

| # | Task | Files | Status |
|---|---|---|---|
| 3.1 | Layout and header: avatars, title, ages subtitle, a "Sign out" button, and the family name. | `resources/web/components/Header.tsx` | [x] |
| 3.2 | Child picker: a dialog with single and multiple modes. | `resources/web/components/KidPicker.tsx` | [x] |
| 3.3 | Filter bar: the type chips and "Liked by me". | `resources/web/components/FilterBar.tsx` | [x] |
| 3.4 | Grid: month sections, justified rows, the tile types, the counts and the child badges. Load 100 moments per page from `/web/api/v1/moments?kid_ids=…`, and the next page when the user scrolls near the end. Load images lazily (`loading="lazy"`), and give each tile its final size before the image arrives. | `resources/web/components/Timeline.tsx`, `TimelineTile.tsx`, `MonthHeader.tsx` | [x] |
| 3.5 | Age pill: find the first visible row with `IntersectionObserver` (threshold 0.5), and show the pill after 50 px of scrolling. | `resources/web/components/AgePill.tsx` | [x] |
| 3.6 | Look-back card: "On this day" and "Then and now", filtered to the selected children. | `resources/web/components/Lookback.tsx` | [x] |
| 3.7 | Skeleton, empty states, the "Refresh" button and the reload after 5 minutes away. | `Timeline.tsx` | [x] |
| 3.8 | Width changes: compute the rows again when the window width changes, without losing the scroll position. | `Timeline.tsx` | [x] |

Done means: every row of the parity list for the grid, header, child picker, filters, age pill, look-back, skeleton and empty states is checked off. It must work in Chrome, Firefox and Safari, in light and dark mode, at 375 px and at 1440 px wide.

## Phase 4: Viewer

Build with opus-builder at `medium` effort. This phase depends on phases 1 and 2, and can run at the same time as phase 3.

| # | Task | Files | Status |
|---|---|---|---|
| 4.1 | Viewer frame: the dark full-screen layer, movement with keys, swipe and buttons, close with Esc, back or a swipe down, and the focus trap. | `resources/web/components/viewer/Viewer.tsx` | [x] |
| 4.2 | Photo page with zoom: wheel, pinch, double click or tap, and drag. | `viewer/PhotoPage.tsx` | [x] |
| 4.3 | Video page: ask for the playback link when the page opens. Use `hls.js` where the browser needs it, and native HLS in Safari. Handle the processing, failed and "could not play" states. | `viewer/VideoPage.tsx` | [x] |
| 4.4 | Story, growth and milestone pages. | `viewer/CardPages.tsx` | [x] |
| 4.5 | Top and bottom bars, with the age pills. | `viewer/ViewerChrome.tsx` | [x] |
| 4.6 | Details panel with the read-only comments. | `viewer/DetailsPanel.tsx` | [x] |
| 4.7 | Download button: a link to `file/original?download=1`. Shown for photos and videos when `permissions.download` is true. The browser resumes a broken download with the range support of task 1.11. | `ViewerChrome.tsx` | [x] |
| 4.8 | Moment link: `?m=<id>` in the address while the viewer is open, with the history API. Opening such a link loads that moment, also when it is not on the first page of the grid. | `Viewer.tsx`, `resources/web/App.tsx` | [x] |

Done means: every viewer row of the parity list is checked off. A 300 MB video downloads with its original name, and a download stopped halfway resumes in Chrome and Firefox. A family member without `download` sees no button.

## Phase 5: Packaging, smoke test and CI

I do this phase myself (the plan owner). It depends on phase 1, and on phase 2 for the build.

| # | Task | Files | Status |
|---|---|---|---|
| 5.1 | Docker: a `node:22` build stage runs `npm ci && npm run build` and copies `public/build` into the FrankenPHP image. The final image has no Node, and it drops `resources/milestones/images/` (the seeder needs only the JSON; the web uses the built WebP files). | `kinlore-api/Dockerfile`, `kinlore-api/.dockerignore` | [x] |
| 5.2 | Host install: `sudo apt install -y nodejs npm`, then `npm ci && npm run build` in `kinlore-api`, in the install and in the update commands. Debian 13 has Node 20.19, which Vite 7 accepts. | `scripts/test-bare-metal.sh` | [x] |
| 5.3 | Smoke test, web section: sign in with curl and a cookie jar, load `/timeline`, list the moments of two children with `kid_ids`, get a thumbnail, download an original and compare its size, check that `POST /web/api/v1/moments` is refused, and sign out. Resume: get the first half of an original with `curl -r`, then the rest with `curl -C -`, and compare the result with the whole file. | `scripts/smoke-test.sh` | [x] |
| 5.5 | Host-install test: run `kinlore:end-web-sessions` and check that the web session ends. | `scripts/test-bare-metal.sh` | [x] |
| 5.4 | CI: run `npm ci`, `npm test` and `npm run build` in the `api` job. The Docker and host-install jobs run the new smoke-test section. | `.github/workflows/tests.yml` | [x] |

## Phase 6: Documentation

Build with opus-builder at `medium` effort. This phase depends on phases 1, 3 and 4.

| # | Task | Files | Status |
|---|---|---|---|
| 6.1 | A new page, "Web timeline": how to sign in, what the web can and cannot do, downloads and permissions, signing out, and the session length. Add it to the app guide in the sidebar. | new `docs/app/web-timeline.md`, `docs/.vitepress/config.ts` | [x] |
| 6.2 | API rules: a section for `/web/api` (session, GET only), `kid_ids` and `?download=1`. | `docs/reference/api.md` | [x] |
| 6.3 | `SESSION_LIFETIME` and the secure cookie. Remove the `SANCTUM_STATEFUL_DOMAINS` row: the setting has no effect since phase 1, and `docker-compose.yml` no longer sets it. | `docs/self-hosting/configuration.md` | [x] |
| 6.4 | The Node build step in the host install and in updating. | `docs/self-hosting/bare-metal.md`, `docs/self-hosting/updating.md`, `docs/self-hosting/requirements.md` | [x] |
| 6.5 | Web sessions in the security page: what they are, and how they end. | `docs/self-hosting/security.md` | [x] |
| 6.6 | The web timeline in "Family and permissions": the `download` permission now also controls the web button. | `docs/app/family-and-permissions.md` | [x] |
| 6.7 | Changelog entry and roadmap. | `CHANGELOG.md`, `docs/project/roadmap.md` | [x] |
| 6.8 | The new command `kinlore:end-web-sessions`, and the resumable downloads. | `docs/reference/commands.md`, `docs/reference/api.md` | [x] |
| 6.9 | For contributors: how to add a language to the web, and how to change a milestone in the shared source. | `CONTRIBUTING.md` | [x] |

Done means: `npm run docs:build` passes with no dead link, and the pages use the style of the other pages.

## Phase 7: Final check and release

| # | Task | Status |
|---|---|---|
| 7.1 | A final check against this plan, by sonnet-checker at `high` effort, with a security reading of phase 1: sign-in, sessions, the read-only rule and the download. | [x] |
| 7.2 | Fix what the check finds, then check again. | [x] |
| 7.3 | Every row of the parity list is checked off. | [x] |
| 7.4 | All tests pass: PHPUnit, Vitest, the Docker CI modes and the host-install test. | [x] |
| 7.5 | A pull request to `main`, with the test results. | [x] |

## Phase M: Mobile app, shared milestones

Location: the repository `kinlore-mobile`. Build with opus-builder at `medium` effort. This phase depends on task 1.13.

| # | Task | Files | Status |
|---|---|---|---|
| M.1 | A script copies `milestones.json` and the images from a `kinlore-server` checkout or from a given tag on GitHub, and writes the image map that React Native needs (static `require` calls). | new `scripts/sync-milestones.mjs`, new `src/data/milestoneImages.generated.ts` | [x] |
| M.2 | Rename the folder `assets/milstones/` to `assets/milestones/`, and use the generated map in `src/data/milestones.ts`. | `assets/`, `src/data/milestones.ts` | [x] |
| M.3 | `node scripts/sync-milestones.mjs --check` fails when the app's copy differs from the server's `main`. Run it in the app's CI. | `scripts/sync-milestones.mjs`, the app's CI workflow | [x] |

Done means: the app shows the same 83 milestone images as before, and `--check` passes.

## Team and order

| Part | Who | Effort | Depends on |
|---|---|---|---|
| Phase 1: server | opus-builder | high | none |
| Phase 2: web rules and build | opus-builder | medium | none |
| Phase 3: web screens | opus-builder | medium | 1, 2 |
| Phase 4: viewer | opus-builder | medium | 1, 2 |
| Phase 5: packaging and CI | plan owner | none | 1, 2 |
| Phase 6: documentation | opus-builder | medium | 1, 3, 4 |
| Phase M: mobile milestones | opus-builder | medium | 1.13 |
| Phase 7: final check | sonnet-checker | high | all |

Phases 1 and 2 run at the same time. Phases 3 and 4 run at the same time, on separate files. No two builders work on the same file at the same time.

## Risks

| Risk | What to do |
|---|---|
| A write route ends up under `/web/api` later. | Test T1.1 fails the build. |
| The session cookie leaks over plain HTTP. | Task 1.7 sets `Secure` with an `https` `APP_URL`. The security page explains it. |
| Thousands of thumbnails make the page slow. | Lazy images, 100 moments per page, and a fixed tile size before each image loads. Measure with 5,000 moments before the release. |
| `hls.js` is blocked by the CSP. | Task 1.7 adds `worker-src`. Test the video in Chrome, Firefox and Safari. |
| The ages differ between the app and the web. | Test T2.1 holds a table of expected texts from the app's code. Run the same table in the app when it gets tests (see open issues). |
| A host install has no Node. | Task 5.2 and the host-install test add the build step. Document it in phase 6. |
| The 50 MB of milestone images make the repository and the image large. | The web uses 480 px WebP files from the build (task 2.8). The final Docker image drops the PNG files (task 5.1). |
| A range request on S3 storage reads the whole object. | Task 1.11 sends the `Range` header to S3. Test T1.10 checks it with a fake client, and the Docker smoke test checks it with SeaweedFS. |
| A hard-coded text slips past the translation files. | The ESLint rule of task 2.9 and test T2.5 fail the build. |
| A date uses the browser clock and not the family helper. | Task 2.10 forbids it. The final check greps for `new Date(` and `DateTime.local(` outside the helper. |

## Open issues

Add a row for each blocker or question that comes up during the work.

| Date | Issue | Phase | Owner | Resolution |
|---|---|---|---|---|
| 2026-12-03 | Web sessions are not in the app's list of signed-in devices. | 1 | | Accepted (D10). The admin ends them with `kinlore:end-web-sessions`. A list in the app may come later. |
| 2026-12-03 | The milestone list and images exist in two repositories. | 1, M | | Done (D14): task 1.13 here, phase M in Kinlore/kinlore-mobile#5. |
| 2026-12-03 | The family time zone comes only from the browser. | 2 | | Done (D20): the server sends the host's zone, and the web helper of task 2.10 uses it. |
| 2026-12-03 | `kinlore-mobile` has no test files. Correction: it has self-checks (`*.selfcheck.ts`, run by `npm test`), which the first search missed. The web ports the age and grid rules without tests to copy. Not a blocker: T2.1 and T2.2 set the expected results. | 2 | | Open: add the same tables to the app later. |

## Change log of this plan

| Date | Change |
|---|---|
| 2026-12-03 | Plan written and approved. Phase 0 done. |
| 2026-12-03 | Pull request #7 merged. Phase M done in Kinlore/kinlore-mobile#5 (merged): `assets/milestones/`, `npm run milestones:sync`, and a CI check (`npm run milestones:check`) against kinlore-server `main`. The CI `web` job needed one fix: Vitest runs without the Laravel Vite plugin, which refuses a dev server when `CI` is set. |
| 2026-12-03 | 7.5 done: pull request #7 (https://github.com/Kinlore/kinlore-server/pull/7). Phase M follows in `kinlore-mobile`. |
| 2026-12-03 | D20 done: `App\Support\FamilyTime` finds the host zone (TZ, then the mounted host file, the `/etc/localtime` link, `/etc/timezone`, a file match by bytes or by rule, then UTC). 297 PHP tests pass, with 8 new ones. Checked on macOS: a host install reads `Europe/Brussels`; Docker with the mount reads `Europe/Brussels`; `TZ` wins; without the mount it is UTC. The host-install test changes the Debian zone and checks it. Windows is not tested: there `TZ` is the documented way. |
| 2026-12-03 | 7.4 done: 289 PHP tests, 107 Vitest tests, lint, type check, the Docker smoke test (76 of 76) and the host-install test (all steps, 76 of 76 through FrankenPHP and nginx) pass. On Docker, `KINLORE_WEB_TIMELINE=false` gives 404 on `/login`, `/timeline` and `/web/api` while the API works. |
| 2026-12-03 | Final check (7.1) by sonnet-checker at `high`: nothing serious. The security reading found no write path for a browser session, no authorisation gap and no header injection; range edge cases were probed on the S3 storage. Four small findings, all fixed (7.2): test cache files were tracked in git (now ignored); this page still said "No code is written yet"; sign-out also ended "Keep me signed in" in the member's other browsers (now this browser only, with a test); a refresh with 60 or more loaded pages could hit the request limit (now at most 10 pages, with a test). 289 PHP tests and 107 Vitest tests pass. |
| 2026-12-03 | Decision D19 added during the build: `KINLORE_WEB_TIMELINE` turns the web timeline on or off, default on. Task 1.16 and test T1.15 done; 288 PHP tests pass. |
| 2026-12-03 | Phases 3 and 4 done: 106 Vitest tests pass. Browser check in Chrome on the Docker stack, at 1440 px light and 375 px dark: sign-in, timeline, child picker with several children, age pill, look-back, viewer, details, HLS video through `hls.js`, arrow keys, the back button and a shared moment link, with no console errors and no failed requests. The age pill now wraps on narrow screens with many children (the app's pill does not). Not yet checked by hand: Firefox and Safari (native HLS), zoom gestures on a touch screen, and 5,000 moments. |
| 2026-12-03 | Decision D18 added during the build: setup signs the admin in and opens the timeline. Task 1.15 and test T1.14 done. |
| 2026-12-03 | Phases 5 and 6 done. The Docker smoke test passes 76 of 76, with 17 web checks (sign-in, `kid_ids`, download, 206 and 416, a resumed download through SeaweedFS, refused writes, sign-out). The host-install test passes on Debian 13, with the Node build and `kinlore:end-web-sessions`. `SANCTUM_STATEFUL_DOMAINS` is removed from `docker-compose.yml`. CI has a new `web` job. `hls.js` loads only when a video plays (main bundle 448 KB instead of 1.04 MB). |
| 2026-12-03 | Phase 2 done: 59 Vitest tests, lint, type check and build pass. The 25 age cases of T2.1 give the same texts in the app's `utils/date.ts`. `@vitejs/plugin-react` is pinned to 5 and `vite-imagetools` to 10, because their newest versions need Vite 8. The date lint rule also blocks `Date.now()` and the Luxon parsers outside `familyTime.ts`. |
| 2026-12-03 | Phase 1 done: 284 PHP tests pass. Extra changes: Sanctum's cookie mode is off on `/api` (Bearer tokens only, test T1.2), `/timeline` also checks the session version, and two descriptions in `openapi.yaml` are quoted so that a strict YAML parser reads the file. |
| 2026-12-03 | Decision D17 added: the Kinlore icon as the favicon of every web page. New task 1.14 and test T1.13. |
| 2026-12-03 | Decisions D9–D16 added after the first review: every member, web sessions ended by command, resumable downloads, Node in the build, the shared sign-in limit, one milestone source, a family date helper, and translations from the start. New tasks 1.11–1.13, 2.9–2.10, 5.5, 6.8–6.9, phase M, and tests T1.10–T1.12 and T2.5–T2.6. |
