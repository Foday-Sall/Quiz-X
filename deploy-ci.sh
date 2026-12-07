#!/usr/bin/env bash
# Run on the VPS by GitHub Actions over SSH (the deploy key is locked to this command).
# Pulls the latest main and redeploys the site with deploy.sh.
set -euo pipefail
cd /home/ubuntu/Quiz-X
git fetch origin main
git pull --ff-only origin main
git log --oneline -1
./backend/deploy.sh
./deploy.sh
