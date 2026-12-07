#!/usr/bin/env bash
# Runs the WordPress site (wp.quiz.gm) in its container on this VPS. Safe to re-run.
# Secrets are read from /home/ubuntu/quizx-wordpress/.env, which is not in git (mode 600).
# WordPress files and uploads live in the Docker volume quizx-wordpress-html.
set -euo pipefail

readonly CONTAINER=quizx-wordpress
readonly VOLUME=quizx-wordpress-html
readonly ENV_FILE=/home/ubuntu/quizx-wordpress/.env
readonly IMAGE=wordpress:6-php8.3-apache

docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker run -d --name "$CONTAINER" --restart unless-stopped --network quizx-net \
    -p "172.18.0.1:8098:80" \
    --env-file "$ENV_FILE" \
    -v "$VOLUME":/var/www/html \
    "$IMAGE" >/dev/null

echo "WordPress container started on 172.18.0.1:8098 (served as https://wp.quiz.gm)"
