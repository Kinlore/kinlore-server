#!/usr/bin/env bash
# Proves docs/self-hosting/bare-metal.md (the export of the two 300 MB test videos needs several minutes on a small machine): runs the guide's commands on a clean Debian 13 in a throwaway
# container (no Docker Compose, no services of this repo), then runs the end-to-end smoke test
# against the result, once through FrankenPHP and once through nginx in front of it.
# Usage: scripts/test-bare-metal.sh        Needs: docker.
# The inner script comes in on stdin, so every command that reads stdin gets -nostdin or </dev/null.
# A container has no systemd, so the script starts FrankenPHP, nginx and the two queue
# workers by hand; every other command is the one in the guide.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

docker run --rm -i -v "$ROOT":/src:ro debian:13 bash -euo pipefail <<'INNER'
export DEBIAN_FRONTEND=noninteractive
step() { echo; echo "=== $*"; }

step "1. Packages"
apt-get update -qq
# The FrankenPHP package source of the guide: FrankenPHP and thread-safe PHP 8.5
apt-get install -y -qq curl ca-certificates >/dev/null
VERSION=85
mkdir -p /etc/apt/keyrings
curl -fsSL https://pkg.henderkes.com/api/packages/${VERSION}/debian/repository.key -o /etc/apt/keyrings/static-php${VERSION}.asc
echo "deb [signed-by=/etc/apt/keyrings/static-php${VERSION}.asc] https://pkg.henderkes.com/api/packages/${VERSION}/debian php-zts main" > /etc/apt/sources.list.d/static-php${VERSION}.list
apt-get update -qq
apt-get install -y -qq frankenphp php-zts-cli php-zts-pdo-sqlite php-zts-pdo-pgsql php-zts-gd php-zts-zip \
  php-zts-intl php-zts-mbstring php-zts-bcmath php-zts-xml php-zts-curl php-zts-exif php-zts-pcntl php-zts-fileinfo \
  ffmpeg libheif-examples git unzip curl sqlite3 rsync >/dev/null
# Composer from getcomposer.org, as the guide does: Debian's composer package brings a second PHP
(cd /tmp && curl -fsSLO https://getcomposer.org/download/latest-stable/composer.phar \
  && curl -fsSL https://getcomposer.org/download/latest-stable/composer.phar.sha256sum | sha256sum -c \
  && install -m 755 composer.phar /usr/local/bin/composer && rm composer.phar)
command -v heif-dec >/dev/null   # the HEIC decoder of the guide's package list
php -v | head -1; frankenphp version
apt-get install -y -qq jq uuid-runtime >/dev/null   # test only: the smoke test needs them
apt-get install -y -qq procps >/dev/null   # test only: pkill and pgrep stand in for systemctl stop (a real Debian host has them)

step "2. Code and data folders"
mkdir -p /srv/kinlore && cp -a /src/. /srv/kinlore/
# The copy stands in for "git clone": drop what a clone does not have
cd /srv/kinlore/kinlore-api && rm -rf vendor node_modules public/build .env bootstrap/cache/*.php storage/logs/*.log storage/framework/cache/data/* && cd /
mkdir -p /var/lib/kinlore/media
touch /var/lib/kinlore/database.sqlite
chown -R www-data:www-data /var/lib/kinlore

step "3. Install and configure"
cd /srv/kinlore/kinlore-api
composer install --no-dev --optimize-autoloader --no-interaction --quiet
# The web timeline: Node builds the browser code into public/build (Debian 13 has Node 20.19)
apt-get install -y -qq nodejs npm >/dev/null
npm ci --no-audit --no-fund --loglevel=error && npm run build >/dev/null && test -s public/build/manifest.json && echo "web code built"
cp ../deploy/bare-metal/env.example .env
php artisan key:generate --force
sed -i 's#^APP_URL=.*#APP_URL=http://localhost#' .env
chown -R www-data:www-data storage bootstrap/cache
chown root:www-data .env && chmod 640 .env

step "4. PHP limits"
cp ../deploy/bare-metal/php-kinlore.ini /etc/php-zts/conf.d/99-kinlore.ini
test "$(php -r 'echo ini_get("upload_max_filesize");')" = 512M

step "5. Database"
# Not exported: the admin comes from the setup page in step 8b, not from the seeder
SEED_USER_NAME="Test Admin" SEED_USER_EMAIL=admin@example.test SEED_USER_PASSWORD='BareMetal-12345'
runuser -u www-data -- php artisan migrate --force --seed
runuser -u www-data -- php artisan config:cache
runuser -u www-data -- php artisan route:cache
runuser -u www-data -- php artisan view:cache

step "6. FrankenPHP"
mkdir -p /etc/systemd/system/frankenphp.service.d
cp ../deploy/bare-metal/frankenphp-kinlore.conf /etc/systemd/system/frankenphp.service.d/kinlore.conf
# Both site blocks at once: ":80" for the home-network way, and the nginx block for step 7
sed -e 's#^photos.example.com {#:80 {#' -e '/^# http:\/\/:28461 {/,/^# }/s/^# //' ../deploy/bare-metal/Caddyfile > /etc/frankenphp/Caddyfile
grep -q '^http://:28461 {' /etc/frankenphp/Caddyfile
frankenphp validate --config /etc/frankenphp/Caddyfile >/dev/null 2>&1
# What systemd does on a real host with the package unit and the drop-in: the user, the folder
# (StateDirectory), the environment and the right to use port 80 (AmbientCapabilities)
DROPIN=/etc/systemd/system/frankenphp.service.d/kinlore.conf
test "$(sed -n 's/^User=//p' $DROPIN)" = www-data
mkdir -p /var/lib/frankenphp && chown www-data:www-data /var/lib/frankenphp
start_frankenphp() {
  # shellcheck disable=SC2046
  (cd /var/lib/frankenphp && env $(sed -n 's/^Environment=//p' $DROPIN | tr '\n' ' ') \
    setpriv --reuid=www-data --regid=www-data --init-groups --inh-caps=+net_bind_service --ambient-caps=+net_bind_service \
    frankenphp run --config /etc/frankenphp/Caddyfile >>/var/log/frankenphp.log 2>&1 &)
  for _ in $(seq 1 30); do curl -fsS -o /dev/null http://localhost/api/health 2>/dev/null && return; sleep 1; done
  tail -40 /var/log/frankenphp.log; return 1
}
start_frankenphp
ps -o user=,args= -C frankenphp | head -1
grep -q 'worker' /var/log/frankenphp.log && echo "worker mode is on"

step "7. nginx in front of FrankenPHP (on port 8081 here, as port 80 is FrankenPHP's)"
apt-get install -y -qq nginx >/dev/null   # after FrankenPHP is configured, as in the guide
sed -e 's#listen 80;#listen 8081;#' -e 's#listen \[::\]:80;##' -e 's#server_name photos.example.com;#server_name _;#' \
  ../deploy/bare-metal/nginx.conf > /etc/nginx/sites-available/kinlore
ln -sf /etc/nginx/sites-available/kinlore /etc/nginx/sites-enabled/kinlore && rm -f /etc/nginx/sites-enabled/default
nginx -t 2>&1 | tail -1
nginx

step "8. Queue workers (the two systemd units run these commands)"
start_workers() {
  for unit in kinlore-queue kinlore-queue-default; do
    WORKER_CMD=$(sed -n 's/^ExecStart=//p' "/srv/kinlore/deploy/bare-metal/$unit.service")
    WORKER_DIR=$(sed -n 's/^WorkingDirectory=//p' "/srv/kinlore/deploy/bare-metal/$unit.service")
    test -n "$WORKER_CMD" && test "$WORKER_DIR" = /srv/kinlore/kinlore-api
    echo "$unit: $WORKER_CMD"
    # shellcheck disable=SC2086
    (cd "$WORKER_DIR" && runuser -u www-data -- $WORKER_CMD >>"/var/log/$unit.log" 2>&1 &)
  done
}
start_workers

step "8b. Admin account on the setup page, with the token of the command (guide step 8)"
sleep 2
SETUP=$(runuser -u www-data -- php artisan kinlore:setup-token | sed -n 's/^Setup token: //p')
test "${#SETUP}" -ge 32
CSRF=$(curl -fsS -c /tmp/setup-jar http://localhost/setup | sed -n 's/.*name="_token" value="\([^"]*\)".*/\1/p')
test -n "$CSRF"
END=$(curl -fsS -L -b /tmp/setup-jar -c /tmp/setup-jar -o /tmp/setup-done.html -w '%{url_effective}' --data-urlencode "_token=$CSRF" --data-urlencode "setup_token=$SETUP" \
  --data-urlencode "first_name=${SEED_USER_NAME%% *}" --data-urlencode "last_name=${SEED_USER_NAME#* }" --data-urlencode "email=$SEED_USER_EMAIL" \
  --data-urlencode "password=$SEED_USER_PASSWORD" --data-urlencode "password_confirmation=$SEED_USER_PASSWORD" http://localhost/setup)
# Setup signs the new admin in and opens the web timeline
test "$END" = http://localhost/timeline
grep -q '__KINLORE__' /tmp/setup-done.html
# No friendly_name sent: the server suggests "<first> <last> Family"
grep -q 'Test Admin Family' /tmp/setup-done.html
test ! -e storage/app/setup-token
runuser -u www-data -- php artisan kinlore:setup-token | grep -q 'already set up'
echo "admin created with the setup token; the token file is gone"
rm -f /tmp/setup-jar /tmp/setup-done.html

step "9. Checks from the guide"
sleep 2
curl -fsS http://localhost/api/health; echo
curl -fsS http://localhost:8081/api/health; echo
curl -fsS http://localhost/api/auth/setup-status; echo
test "$(curl -s -o /dev/null -w '%{http_code}' http://localhost/.env)" = 404
test "$(curl -s -o /dev/null -w '%{http_code}' http://localhost/.htaccess)" = 404
runtime_user() { runuser -u www-data -- "$@"; }
runtime_user php artisan about --only=environment | sed -n 1,12p

step "10. Large file through both web servers (300 MB; the PHP memory limit is 1 GB)"
TOKEN=$(curl -fsS -X POST http://localhost/api/auth/login -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"email\":\"$SEED_USER_EMAIL\",\"password\":\"$SEED_USER_PASSWORD\"}" | jq -r .data.token)
KID=$(curl -fsS -X POST http://localhost/api/v1/kids -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"name":"Big File Kid","date_of_birth":"2024-01-01","avatar_color":"#88aaff"}' | jq -r .data.id)
ffmpeg -nostdin -loglevel error -y -f lavfi -i "testsrc2=size=1280x720:rate=30,noise=alls=100:allf=t" -t 5 -c:v libx264 -preset ultrafast -qp 0 -pix_fmt yuv420p /tmp/big.mp4
SIZE=$(stat -c %s /tmp/big.mp4); echo "test video: $SIZE bytes"
for base in http://localhost http://localhost:8081; do
  MID=$(curl -fsS -H "Authorization: Bearer $TOKEN" -H 'Accept: application/json' -F kid_id="$KID" -F "file=@/tmp/big.mp4;type=video/mp4" "$base/api/v1/moments" | jq -r .data.moment.id)
  GOT=$(curl -fsS -o /dev/null -w '%{size_download}' -H "Authorization: Bearer $TOKEN" "$base/api/v1/moments/$MID/file/original")
  echo "$base upload ok, original download $GOT bytes"
  test "$GOT" = "$SIZE"
done
rm -f /tmp/big.mp4

step "10b. Wait until the worker has converted the two large videos (slow on a small machine)"
# Before the backup: a backup taken in the middle of a conversion restores a job that nobody works on
for _ in $(seq 1 180); do
  LEFT=$(sqlite3 /var/lib/kinlore/database.sqlite "select count(*) from jobs")
  [ "$LEFT" = 0 ] && break; sleep 10
done
echo "jobs left: $LEFT"; test "$LEFT" = 0

step "11. Backup script (three runs: what a run deletes or overwrites goes to old/<date>)"
B=/tmp/kinlore-backup OLD=/tmp/kinlore-backup/old/$(date +%F)
sh ../deploy/bare-metal/kinlore-backup.sh $B
test -s $B/database.sqlite; test -d $B/media; test -s $B/env
echo marker > /var/lib/kinlore/media/backup-test-marker
sh ../deploy/bare-metal/kinlore-backup.sh $B
test -s $OLD/database.sqlite; test -s $OLD/env; test -f $B/media/backup-test-marker
rm /var/lib/kinlore/media/backup-test-marker
sh ../deploy/bare-metal/kinlore-backup.sh $B
test ! -e $B/media/backup-test-marker; test "$(cat $OLD/media/backup-test-marker)" = marker; echo "old/ keeps the deleted file"

step "12. Password reset command"
runtime_user php artisan kinlore:reset-password "$SEED_USER_EMAIL" --password='BareMetal-67890' | tail -1
runtime_user php artisan queue:failed | tail -2
runtime_user php artisan seaweedfs:test >/dev/null && echo "storage check ok"

step "12a. End web sessions from the command line"
J=/tmp/web-jar
WT=$(curl -fsS -c $J -b $J http://localhost/login | grep -o 'name="_token" value="[^"]*"' | sed 's/.*value="//; s/"$//')
curl -s -o /dev/null -c $J -b $J --data-urlencode "_token=$WT" --data-urlencode "email=$SEED_USER_EMAIL" --data-urlencode 'password=BareMetal-67890' http://localhost/login
test "$(curl -s -o /dev/null -w '%{http_code}' -b $J -H 'Accept: application/json' http://localhost/web/api/v1/kids)" = 200
runtime_user php artisan kinlore:end-web-sessions "$SEED_USER_EMAIL" | tail -1
test "$(curl -s -o /dev/null -w '%{http_code}' -b $J -H 'Accept: application/json' http://localhost/web/api/v1/kids)" = 401
echo "the web session ended"; rm -f $J

step "12b. Update commands (all but 'git pull')"
composer install --no-dev --optimize-autoloader --no-interaction --quiet
npm ci --no-audit --no-fund --loglevel=error && npm run build >/dev/null
runtime_user php artisan migrate --force | tail -1
runtime_user php artisan config:cache >/dev/null && runtime_user php artisan route:cache >/dev/null && runtime_user php artisan view:cache >/dev/null
# The guide's "systemctl restart frankenphp": the worker keeps the code in memory
pkill -f 'frankenphp run' && while pgrep -f 'frankenphp run' >/dev/null; do sleep 1; done; start_frankenphp
curl -fsS http://localhost/api/health; echo

step "12b2. Host time zone: the server follows /etc/localtime after a new config cache"
runtime_user php artisan about --only=kinlore | grep -q 'Etc/UTC\|UTC'
ln -sf /usr/share/zoneinfo/Asia/Tokyo /etc/localtime   # what "timedatectl set-timezone Asia/Tokyo" does
runtime_user php artisan config:cache >/dev/null
runtime_user php artisan about --only=kinlore | grep -q 'Asia/Tokyo' && echo "family time zone follows the host"
pkill -f 'frankenphp run' && while pgrep -f 'frankenphp run' >/dev/null; do sleep 1; done; start_frankenphp
curl -fsS http://localhost/api/health; echo

step "12c. Restore from the backup of step 11, onto an empty media folder"
# The guide's restore commands; pkill stands in for "systemctl stop kinlore-queue kinlore-queue-default frankenphp"
pkill -f 'artisan queue:work' || true; pkill -f 'frankenphp run' || true
for _ in $(seq 1 60); do pgrep -f 'artisan queue:work|frankenphp run' >/dev/null || break; sleep 1; done
if pgrep -f 'artisan queue:work|frankenphp run' >/dev/null; then echo "workers or FrankenPHP did not stop" >&2; exit 1; fi
rm -rf /var/lib/kinlore/media/*   # a lost media disk
rm -f /var/lib/kinlore/database.sqlite-wal /var/lib/kinlore/database.sqlite-shm
cp /tmp/kinlore-backup/database.sqlite /var/lib/kinlore/database.sqlite
rsync -a /tmp/kinlore-backup/media/ /var/lib/kinlore/media/
cp /tmp/kinlore-backup/env /srv/kinlore/kinlore-api/.env
chown -R www-data:www-data /var/lib/kinlore
chown root:www-data /srv/kinlore/kinlore-api/.env
runtime_user php artisan migrate --force | tail -1
runtime_user php artisan config:cache >/dev/null
start_frankenphp; start_workers; sleep 2
# The backup is older than the password reset of step 12: only the restored database knows the first password
TOKEN=$(curl -fsS -X POST http://localhost/api/auth/login -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"email\":\"$SEED_USER_EMAIL\",\"password\":\"$SEED_USER_PASSWORD\"}" | jq -r .data.token)
test -n "$TOKEN"; test "$TOKEN" != null; echo "restored database is served"
# The media folder was empty: the 300 MB video of step 10 can only come from the backup
GOT=$(curl -fsS -o /dev/null -w '%{size_download}' -H "Authorization: Bearer $TOKEN" "http://localhost/api/v1/moments/$MID/file/original")
test "$GOT" = "$SIZE"; echo "restored media is served"

step "13. End-to-end smoke test through FrankenPHP"
sleep 61   # sign-in limit: 5 per minute
SMOKE_EXPORT_WAIT=900 bash /srv/kinlore/scripts/smoke-test.sh http://localhost "$SEED_USER_EMAIL" "$SEED_USER_PASSWORD" </dev/null | grep -A2 -E "FAIL|Passed:"

step "14. End-to-end smoke test through nginx in front of FrankenPHP"
sleep 61
SMOKE_EXPORT_WAIT=900 bash /srv/kinlore/scripts/smoke-test.sh http://localhost:8081 "$SEED_USER_EMAIL" "$SEED_USER_PASSWORD" </dev/null | grep -A2 -E "FAIL|Passed:"

echo; echo "BARE METAL GUIDE: ALL STEPS PASSED"
INNER
