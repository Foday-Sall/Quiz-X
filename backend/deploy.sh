#!/usr/bin/env bash
# Deploys the Laravel API on this VPS: production PHP packages, database migrations and the backend container.
# The container listens on 172.18.0.1:8097; the frontend's nginx forwards /api/ there. Safe to run from anywhere.
set -euo pipefail
cd "$(dirname "$0")"

readonly CONTAINER=quizx-backend
readonly NETWORK=quizx-net
readonly PORT=8097
readonly IMAGE=serversideup/php:8.4-fpm-nginx
readonly APP_PATH=/var/www/html
readonly RUN_AS="$(id -u):$(id -g)"

# Composer runs in a throwaway container as this user, so the files stay owned by this user.
composer() {
    docker run --rm --user "$RUN_AS" -e HOME=/tmp -e COMPOSER_HOME=/tmp/composer \
        -v "$PWD":"$APP_PATH" -w "$APP_PATH" composer:2 composer "$@"
}

# Artisan runs at the same path as the web container, so cached config and route paths match.
artisan() {
    docker run --rm --network host --user "$RUN_AS" -e HOME=/tmp \
        --entrypoint php -v "$PWD":"$APP_PATH" -w "$APP_PATH" "$IMAGE" artisan "$@"
}

# The web workers run as www-data. Give that group write access to the writable folders
# (run as root, because files are owned by this user). Ownership stays with this user.
allow_web_writes() {
    docker run --rm --user 0:0 --entrypoint sh -v "$PWD":"$APP_PATH" -w "$APP_PATH" "$IMAGE" -c \
        'chgrp -R 33 storage bootstrap/cache && chmod -R g+rwX storage bootstrap/cache && find storage bootstrap/cache -type d -exec chmod g+s {} +'
}

composer install --no-dev --optimize-autoloader --no-interaction --no-progress
artisan config:clear
artisan migrate --force --no-interaction
artisan config:cache
artisan route:cache
artisan event:cache
allow_web_writes

docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker run -d --name "$CONTAINER" --restart unless-stopped --network "$NETWORK" \
    -p "172.18.0.1:${PORT}:8080" \
    -v "$PWD":"$APP_PATH" \
    -e APP_BASE_DIR="$APP_PATH" \
    "$IMAGE" >/dev/null

for _ in $(seq 1 30); do
    if curl -fsS "http://172.18.0.1:${PORT}/up" >/dev/null 2>&1; then
        echo "Backend is up on 172.18.0.1:${PORT}"
        exit 0
    fi
    sleep 2
done

echo "Backend did not become healthy; check: docker logs ${CONTAINER}" >&2
exit 1
