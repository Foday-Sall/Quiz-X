#!/usr/bin/env bash
# Build the landing page and serve it on this VPS (port 80) with nginx in Docker.
set -e
cd "$(dirname "$0")/frontend"
npm ci --no-audit --no-fund
npm run build
docker rm -f quizgm-app quizx-frontend >/dev/null 2>&1 || true
docker run -d --name quizx-frontend --restart unless-stopped -p 80:80 -p 443:443 \
  -v "$PWD/dist":/usr/share/nginx/html:ro -v "$PWD/nginx.conf":/etc/nginx/conf.d/default.conf:ro \
  -v /home/ubuntu/certs/quizx:/etc/nginx/certs:ro \
  -v /home/ubuntu/certs/wp:/etc/nginx/wp-certs:ro \
  nginx:alpine
echo "Deployed: http://$(curl -4s ifconfig.me)"
