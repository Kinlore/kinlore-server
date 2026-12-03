# Web timeline: Vite builds the browser code into public/build. The final image has no Node.
FROM node:22-trixie-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY vite.config.js tsconfig.json ./
COPY resources/web ./resources/web
COPY resources/milestones ./resources/milestones
RUN npm run build

# FrankenPHP (Caddy with PHP built in) runs Laravel in worker mode; supervisord adds the queue workers.
# Official image, Debian variant: FrankenPHP recommends glibc over Alpine's musl for PHP threads.
FROM dunglas/frankenphp:1-php8.5-trixie

# System tools: ffmpeg converts videos, heif-dec (libheif-examples) decodes HEIC photos, setcap (libcap2-bin) is used below
RUN apt-get update && apt-get install -y --no-install-recommends \
    supervisor \
    git \
    curl \
    unzip \
    ffmpeg \
    libheif-examples \
    libcap2-bin \
    && rm -rf /var/lib/apt/lists/*

# PHP extensions (mbstring and OPcache are in the image already)
RUN install-php-extensions \
    pdo_pgsql \
    exif \
    pcntl \
    bcmath \
    gd \
    zip \
    intl

# OPcache settings
RUN echo "opcache.enable=1" >> "$PHP_INI_DIR/conf.d/opcache.ini" \
    && echo "opcache.memory_consumption=128" >> "$PHP_INI_DIR/conf.d/opcache.ini" \
    && echo "opcache.interned_strings_buffer=8" >> "$PHP_INI_DIR/conf.d/opcache.ini" \
    && echo "opcache.max_accelerated_files=10000" >> "$PHP_INI_DIR/conf.d/opcache.ini" \
    && echo "opcache.revalidate_freq=2" >> "$PHP_INI_DIR/conf.d/opcache.ini"

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Set working directory
WORKDIR /var/www/html

# FrankenPHP: web server and, with KINLORE_DOMAIN, automatic HTTPS. Certificates live in /data.
COPY ./docker/Caddyfile /etc/frankenphp/Caddyfile
ENV XDG_DATA_HOME=/data XDG_CONFIG_HOME=/config
# FrankenPHP runs PHP, so it runs as www-data; this lets it still listen on ports 80 and 443
RUN setcap CAP_NET_BIND_SERVICE=+eip /usr/local/bin/frankenphp

# Copy Supervisor configuration
COPY ./docker/supervisord.conf /etc/supervisord.conf

RUN mkdir -p /var/log/supervisor

# Copy PHP configuration for uploads
COPY ./docker/zz-uploads.ini "$PHP_INI_DIR/conf.d/zz-uploads.ini"

# Copy entrypoint script
COPY ./docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Copy application files
COPY . .
# The built web code; the milestone PNG files were only its input (the seeder needs only milestones.json)
COPY --from=web /app/public/build ./public/build
RUN rm -rf resources/milestones/images

# Install PHP dependencies
RUN /usr/bin/composer install --no-dev --optimize-autoloader --no-interaction

# Config is cached by the entrypoint at run time, so the image holds no environment values
RUN php artisan route:cache && \
    php artisan view:cache

# Set permissions
RUN chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache && \
    chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

# HTTP, and HTTPS (TCP and HTTP/3) when KINLORE_DOMAIN is set
EXPOSE 80 443 443/udp

# Health check: an address inside the container only (docker/Caddyfile)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:28463/api/health || exit 1

# Start via entrypoint (runs supervisor: FrankenPHP and the queue workers)
ENTRYPOINT ["/entrypoint.sh"]
