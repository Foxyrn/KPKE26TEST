#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo "[deploy] installing dependencies"
npm ci

if [ -d .next ]; then
  rm -rf .next.bak
  cp -a .next .next.bak
fi

echo "[deploy] building"
if npm run build; then
  rm -rf .next.bak
else
  echo "[deploy] build failed, restoring previous .next" >&2
  rm -rf .next
  if [ -d .next.bak ]; then
    mv .next.bak .next
  fi
  exit 1
fi

if pm2 describe kpk26 >/dev/null 2>&1; then
  pm2 reload kpk26 --update-env
else
  pm2 start npm --name kpk26 -- start
fi

pm2 save
echo "[deploy] done"
