# Host install without Docker

This guide installs the Kinlore server directly on a Linux machine, without Docker. You install PHP, the database, the web server with HTTPS, and the two workers that convert videos and build exports.

The script `scripts/test-bare-metal.sh` runs the commands of this guide on a clean Debian 13, with FrankenPHP alone and with nginx in front, on each change of the code. See [Test this guide](#test-this-guide).

## What you get

- The code in `/srv/kinlore`.
- The data in `/var/lib/kinlore`: the database file and all photos and videos.
- FrankenPHP, the web server with PHP built in. It runs Laravel in worker mode as the user `www-data`, and it gets the HTTPS certificate.
- Optional: nginx in front of FrankenPHP, if you prefer nginx.
- Two `systemd` services for the workers: `kinlore-queue` converts videos, and `kinlore-queue-default` builds exports.

## What you need

- Debian 13, or Ubuntu 24.04 or later, with `sudo` rights.
- For HTTPS: a host name that points at the machine, and ports 80 and 443 open.

::: tip Not sure?
[Docker Compose](/self-hosting/docker) is shorter: one command starts every part. Choose the host install when you cannot or do not want to run Docker.
:::

The ready-made configuration files are in the folder [`deploy/bare-metal/`](https://github.com/Kinlore/kinlore-server/tree/develop/deploy/bare-metal):

| File | Goes to | Purpose |
|---|---|---|
| `env.example` | `kinlore-api/.env` | Settings: SQLite, local media, no Redis |
| `php-kinlore.ini` | `/etc/php-zts/conf.d/99-kinlore.ini` | Upload size and memory limits, for FrankenPHP and the `php` command |
| `frankenphp-kinlore.conf` | `/etc/systemd/system/frankenphp.service.d/kinlore.conf` | Service settings: user `www-data`, certificate folder, up to 20 PHP threads |
| `Caddyfile` | `/etc/frankenphp/Caddyfile` | FrankenPHP: web server, PHP in worker mode, automatic HTTPS |
| `nginx.conf` | `/etc/nginx/sites-available/kinlore` | nginx in front of FrankenPHP, if you prefer nginx |
| `kinlore-queue.service` | `/etc/systemd/system/` | Worker for videos |
| `kinlore-queue-default.service` | `/etc/systemd/system/` | Worker for exports |
| `kinlore-backup.sh` | stays in the code folder | Backup of database, media and settings |

## 1. Install the packages

Kinlore needs PHP 8.5, Composer, FFmpeg and FrankenPHP. FrankenPHP is the web server, with PHP built in. Debian 13 and Ubuntu 24.04 do not ship FrankenPHP or PHP 8.5. So first add the FrankenPHP package source. The commands are the same on Debian and Ubuntu:

```sh [Add the FrankenPHP package source]
sudo apt update && sudo apt install -y curl ca-certificates
VERSION=85
sudo mkdir -p /etc/apt/keyrings
sudo curl -fsSL https://pkg.henderkes.com/api/packages/${VERSION}/debian/repository.key -o /etc/apt/keyrings/static-php${VERSION}.asc
echo "deb [signed-by=/etc/apt/keyrings/static-php${VERSION}.asc] https://pkg.henderkes.com/api/packages/${VERSION}/debian php-zts main" | sudo tee /etc/apt/sources.list.d/static-php${VERSION}.list
```

The FrankenPHP documentation names this package source. A FrankenPHP maintainer runs it. It gives a thread-safe PHP 8.5.

Then install FrankenPHP, PHP and the tools:

```sh [Install FrankenPHP, PHP and tools]
sudo apt update
sudo apt install -y frankenphp php-zts-cli php-zts-pdo-sqlite php-zts-pdo-pgsql php-zts-gd php-zts-zip \
  php-zts-intl php-zts-mbstring php-zts-bcmath php-zts-xml php-zts-curl php-zts-exif php-zts-pcntl php-zts-fileinfo \
  ffmpeg libheif-examples git unzip curl sqlite3 rsync
```

`libheif-examples` gives the `heif-dec` command. The server needs it for HEIC and HEIF photos from iPhones.

Install Composer from its own site. The `composer` package of Debian installs a second PHP, 8.4, and takes over the `php` command.

```sh [Install Composer]
cd /tmp
curl -fsSLO https://getcomposer.org/download/latest-stable/composer.phar
curl -fsSL https://getcomposer.org/download/latest-stable/composer.phar.sha256sum | sha256sum -c
sudo install -m 755 composer.phar /usr/local/bin/composer && rm composer.phar
```

## 2. Get the code and make the data folder

```sh [Get the code and make the data folder]
sudo git clone https://github.com/Kinlore/kinlore-server.git /srv/kinlore
sudo mkdir -p /var/lib/kinlore/media
sudo touch /var/lib/kinlore/database.sqlite
sudo chown -R www-data:www-data /var/lib/kinlore
```

The `main` branch always holds the newest release.

## 3. Install and configure

```sh [Install dependencies and settings]
cd /srv/kinlore/kinlore-api
sudo composer install --no-dev --optimize-autoloader --no-interaction
sudo cp ../deploy/bare-metal/env.example .env
sudo php artisan key:generate --force
sudo nano .env        # set APP_URL to the address the phones use, for example https://photos.example.com
sudo chown -R www-data:www-data storage bootstrap/cache
sudo chown root:www-data .env && sudo chmod 640 .env
```

Then build the web timeline. Node.js turns the code of the [web timeline](/app/web-timeline) into the files in `public/build`. The server needs Node.js only for this build, at the install and at each update. It does not use Node.js while it runs.

```sh [Build the web timeline]
sudo apt install -y nodejs npm
node --version        # must show v20.19 or newer
sudo npm ci && sudo npm run build
```

Debian 13 has Node.js 20.19. Ubuntu 24.04 has Node.js 18, which is too old for the build. On Ubuntu 24.04, install Node.js 22 from [nodejs.org](https://nodejs.org/en/download) instead of the `nodejs` and `npm` packages.

The settings file uses SQLite and the local disk. So you need no database server, no Redis and no S3 storage. The file explains each value. Two other choices are in it as comments:

- **PostgreSQL instead of SQLite**, for example when several services share one database server:
  ```sh [Create the PostgreSQL database]
  sudo apt install -y postgresql
  sudo -u postgres psql -c "CREATE USER kinlore WITH PASSWORD 'a-long-random-password';"
  sudo -u postgres psql -c "CREATE DATABASE kinlore OWNER kinlore;"
  ```
  Then set `DB_CONNECTION=pgsql` and the `DB_*` values in `.env`.
- **S3 storage instead of the local disk:** set `SEAWEEDFS_DRIVER=s3` and the `SEAWEEDFS_*` values. See [Environment variables](/self-hosting/configuration#host-install-only).

## 4. Allow large uploads in PHP

```sh [Copy the PHP settings]
sudo cp ../deploy/bare-metal/php-kinlore.ini /etc/php-zts/conf.d/99-kinlore.ini
```

FrankenPHP and the `php` command both read this file.

One photo or video can be up to 500 MB. The memory limit is 1 GB, because PHP decodes a large photo in memory to make its previews. Each upload holds one PHP thread until it ends. FrankenPHP starts PHP threads as needed, up to 20 (`KINLORE_PHP_THREADS`). On a machine with 1 or 2 GB of memory, read [Troubleshooting](/self-hosting/troubleshooting#large-photo-uploads-fail-on-a-small-server).

## 5. Create the database

```sh [Migrate and cache the database]
sudo -u www-data php artisan migrate --force --seed
sudo -u www-data php artisan config:cache
sudo -u www-data php artisan route:cache
sudo -u www-data php artisan view:cache
```

`--seed` adds the list of milestones. Run the three `cache` commands again after every change of `.env`, then `sudo systemctl restart frankenphp` (after step 6).

## 6. Set up FrankenPHP

FrankenPHP is the web server and PHP in one. It serves the folder `kinlore-api/public` and runs Laravel in worker mode. It gets and renews the HTTPS certificate by itself. Your host name must point at this machine, and ports 80 and 443 must be open.

The package has a `frankenphp` service with a demo page. These commands make it serve Kinlore:

```sh [Configure FrankenPHP]
sudo mkdir -p /etc/systemd/system/frankenphp.service.d
sudo cp ../deploy/bare-metal/frankenphp-kinlore.conf /etc/systemd/system/frankenphp.service.d/kinlore.conf
sudo cp ../deploy/bare-metal/Caddyfile /etc/frankenphp/Caddyfile
sudo nano /etc/frankenphp/Caddyfile      # replace photos.example.com with your host name
sudo systemctl daemon-reload
sudo systemctl enable frankenphp
sudo systemctl restart frankenphp
```

For a home network without a host name, write `:80` in place of the host name. The server then answers plain HTTP, for example at `http://192.168.1.20`.

The worker keeps the code in memory. So after every update and every change of `.env`, run `sudo systemctl restart frankenphp`. `systemctl reload frankenphp` does not work.

### nginx in front instead (optional)

Use this only if you prefer nginx for HTTPS. FrankenPHP then listens only on `127.0.0.1:28461`, and nginx passes the requests to it.

1. In `/etc/frankenphp/Caddyfile`, delete the block with your host name. Remove `# ` from the four lines of the nginx block at the end. Then restart FrankenPHP:
   ```sh [Restart FrankenPHP]
   sudo systemctl restart frankenphp
   ```
2. Install nginx. It needs port 80, and FrankenPHP holds port 80 until step 1 is done.
   ```sh [Install nginx]
   sudo apt install -y nginx certbot python3-certbot-nginx
   ```
3. Configure nginx:
   ```sh [Configure nginx]
   sudo cp ../deploy/bare-metal/nginx.conf /etc/nginx/sites-available/kinlore
   sudo nano /etc/nginx/sites-available/kinlore     # set server_name
   sudo ln -s /etc/nginx/sites-available/kinlore /etc/nginx/sites-enabled/kinlore
   sudo rm -f /etc/nginx/sites-enabled/default
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d photos.example.com       # adds HTTPS and renews it
   ```

### Firewall

If you use `ufw`, open the web ports:

```sh [Open the web ports]
sudo ufw allow 80,443/tcp
sudo ufw allow 443/udp      # HTTP/3, FrankenPHP only
```

## 7. Start the workers for videos and exports

The server converts videos for streaming in the background, and builds exports there too. Two workers do this. An export can take up to an hour. With its own worker, it does not hold up new videos.

```sh [Start the worker services]
sudo cp ../deploy/bare-metal/kinlore-queue.service ../deploy/bare-metal/kinlore-queue-default.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now kinlore-queue kinlore-queue-default
systemctl status kinlore-queue kinlore-queue-default --no-pager
```

Both show `active (running)`. Two workers are enough for a family.

## 8. Create the admin account

Print the setup token:

```sh [Print the setup token]
sudo -u www-data php artisan kinlore:setup-token
```

Then open your address (`APP_URL`) in a web browser and fill in the setup page. The details are in [Create the first admin](/self-hosting/first-admin).

## Check that it worked

```sh [Check the server]
curl -fsS https://photos.example.com/api/health              # {"status":"ok",...}
curl -fsS https://photos.example.com/api/auth/setup-status   # "needs_setup":false after step 8
curl -s -o /dev/null -w '%{http_code}\n' https://photos.example.com/.env   # must print 404
sudo -u www-data php artisan about --only=environment        # Environment: production, Debug Mode: OFF
systemctl is-active frankenphp kinlore-queue kinlore-queue-default   # and nginx, if you use it
```

For a test of every feature, run the end-to-end test. It creates test data, so run it before the family starts. See [Commands](/reference/commands#end-to-end-test).

## When it does not work

::: details Problems and fixes
| What you see | Cause and fix |
|---|---|
| The browser shows "502" or "Bad Gateway" | FrankenPHP is not running. Run `systemctl status frankenphp` and read `journalctl -u frankenphp -n 50`. |
| A page shows "500" | Read the server log (see [Maintenance](/self-hosting/maintenance#logs)). Often `storage` or `/var/lib/kinlore` is not owned by `www-data`. |
| `npm ci` or `npm run build` fails with a message about the Node.js version | Node.js is too old. `node --version` must show v20.19 or newer. See [step 3](#_3-install-and-configure). |
| `/timeline` shows "500", and the server log has "Vite manifest not found" | The web timeline is not built. Run `sudo npm ci && sudo npm run build` in `/srv/kinlore/kinlore-api`, then `sudo systemctl restart frankenphp`. |
| A changed setting or new code has no effect | Run `sudo -u www-data php artisan config:cache`, then `sudo systemctl restart frankenphp`. |
| A large upload fails with "413" or "POST data is too large" | Step 4 is missing, or FrankenPHP was not restarted. |
| A video stays at "processing" | The video worker is not running: `systemctl status kinlore-queue`. FFmpeg must be at `/usr/bin/ffmpeg`. |
| Videos do not play on an iPhone, or links start with `http://` | `APP_URL` must be the public `https://` address. Run `config:cache` after the change, then `sudo systemctl restart frankenphp`. |
| FrankenPHP gets no certificate | The host name does not point at this machine, or port 80 or 443 is closed. Read `journalctl -u frankenphp -n 50`. |

More is in [Troubleshooting](/self-hosting/troubleshooting).
:::

## Another reverse proxy in front

If this machine already runs a reverse proxy for other sites, see [HTTPS and reverse proxy](/self-hosting/https-and-reverse-proxy).

## Test this guide

```sh [Run the test script]
scripts/test-bare-metal.sh
```

The script needs only Docker. It starts a clean Debian 13 container and follows this guide there, with FrankenPHP on port 80, and nginx on port 8081 in front of FrankenPHP on `127.0.0.1:28461`. The GitHub workflow runs it on every push.

- **Covered:** the packages, the install and settings, the build of the web timeline, the PHP limits, the database, the FrankenPHP and nginx files, both workers, the admin account on the setup page with the token of `kinlore:setup-token`, the checks above, the backup script, a restore from that backup, the update commands, the password reset, the end of a web session with `kinlore:end-web-sessions`, and the storage and failed-job commands. It also uploads and downloads a 300 MB video through FrankenPHP and through nginx, and runs the end-to-end test against each.
- **Not covered:** a container has no `systemd`, no public host name and no firewall. So the script does not run the `systemctl`, `certbot`, `ufw`, `cron` and `git` commands, and it gets no real HTTPS certificate.

## Next steps

- [Create the first admin](/self-hosting/first-admin)
- [Backup and restore](/self-hosting/backup-and-restore)
- [Updating](/self-hosting/updating)
- [Maintenance](/self-hosting/maintenance)
