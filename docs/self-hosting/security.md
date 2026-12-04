# Security

Your server holds private photos of children. This page lists what Kinlore does to protect them, and what you must do as the owner.

## What Kinlore does

- **Setup token.** The setup page always asks for a setup token. A stranger cannot take over a new server before you create the admin.
- **Invitations only.** Nobody can sign up without an invitation from the admin.
- **The family name stays private.** Public pages and endpoints show `APP_NAME`, not the family name. A stranger who finds the address does not learn whose server it is.
- **Sign-in tokens expire.** A sign-in on a phone stops working after 90 days without use.
- **Rate limits.** The server limits sign-in tries, setup tries and invitation checks per network address. For example, sign-in allows 5 tries per minute per network address. Sign-in also allows only 10 tries per minute for one email address, so a forged address does not help.
- **Checked file access.** Every photo goes through the API with a sign-in check. Video and export links are signed and expire: video links after 6 hours, export links after 24 hours.
- **Permissions.** The admin can turn off downloads of original files for each family member.
- **A read-only web timeline.** The web timeline cannot change data. See [Web sessions](#web-sessions).
- **Closed ports in Docker.** PostgreSQL, Redis and the media storage have no port on the host. Only the API container uses them.
- **No root for videos.** The worker that runs FFmpeg on uploaded videos runs as the user `www-data`, not as root.
- **Hidden files.** The web server never serves hidden files such as `.env`.

## Web sessions

A member who signs in to the [web timeline](/app/web-timeline) gets a **web session**: a session cookie in the browser. The app does not use it. The app uses sign-in tokens.

- **The cookie.** The session cookie is `HttpOnly`, so scripts in the page cannot read it. It is `SameSite=Lax`, so other sites cannot send it with their forms. It is `Secure` when `APP_URL` starts with `https://`, so the browser sends it only over HTTPS.
- **Read-only by construction.** The web timeline reads its data from `/web/api`. Only GET routes exist there. A test lists every route under `/web/api` and fails when one allows another method, so a write route cannot slip in. The app's API under `/api` accepts sign-in tokens only, not the session cookie.
- **Same permissions.** A web session has the role and the permissions of the member. The **Download** button and the original files follow the download permission.
- **Shared sign-in limit.** The web sign-in and the app sign-in count together: 5 tries per minute per network address, and 10 tries per minute per email address.
- **Checked on every request.** The server checks the session on each request, and ends it in these cases:
  - after 2 hours without use (`SESSION_LIFETIME`), or after 30 days with "Keep me signed in";
  - when the member signs out;
  - when the password of the member changes, also with `php artisan kinlore:reset-password`;
  - when the admin removes the member;
  - when the server owner runs `php artisan kinlore:end-web-sessions <email>` or `--all`. See [Commands](/reference/commands#kinlore-commands).

The app does not list web sessions with the signed-in devices. To end the web sessions of a member, for example after a lost computer, use `kinlore:end-web-sessions`.

## What you must do

1. **Use HTTPS** for a server on the internet, and set `APP_URL` to the `https://` address. The web session cookie is then `Secure`. See [HTTPS and reverse proxy](/self-hosting/https-and-reverse-proxy).
2. **Keep the secret values secret.** `APP_KEY`, `DB_PASSWORD`, `SEAWEEDFS_KEY` and `SEAWEEDFS_SECRET` must be long random values. Make them with `openssl`, as the install guides show. On a host install, `.env` belongs to `root:www-data` with the mode `640`.
3. **Keep `APP_DEBUG=false`** on a real server. Error details can show private data.
4. **Set `TRUSTED_PROXIES`** to the address of your reverse proxy, if you use one. The default trusts all private networks. `deploy/docker/reverse-proxy.yml` sets it to the address of your proxy by itself (`172.31.250.1`). See [Trusted proxies](/self-hosting/https-and-reverse-proxy#trusted-proxies).
5. **Finish the setup soon** after the first start, and keep the setup token to yourself.
6. **Update** when a new release comes out. Only the newest minor version gets security fixes. See [Updating](/self-hosting/updating).
7. **Make backups**, and keep them in a second place. A backup holds the same private data as the server. Protect it the same way. See [Backup and restore](/self-hosting/backup-and-restore).
8. **Open only the needed ports** in your firewall: 80 and 443 for built-in HTTPS, the port of your proxy, or 28461 for plain HTTP at home. Behind your own proxy, `deploy/docker/reverse-proxy.yml` keeps the Kinlore port on `127.0.0.1`, so only the proxy reaches it.
9. **Give the admin role** only to a person you trust. The admin sees all members and can export everything.

## Check your server

```sh [Check that .env is hidden]
curl -s -o /dev/null -w '%{http_code}\n' https://photos.example.com/.env   # must print 404
```

On a host install, also run `sudo -u www-data php artisan about --only=environment`. It must show `Environment: production` and `Debug Mode: OFF`.

## Report a security problem

Do not open a public issue. Follow [SECURITY.md](https://github.com/Kinlore/kinlore-server/blob/develop/SECURITY.md). It explains how to report a problem in private.

## Next steps

- [HTTPS and reverse proxy](/self-hosting/https-and-reverse-proxy)
- [Backup and restore](/self-hosting/backup-and-restore)
- [Updating](/self-hosting/updating)
