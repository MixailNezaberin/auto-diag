#!/bin/sh
set -eu

# Устанавливаем зависимости для Linux в именованный том при первом запуске
# и при изменении package-lock.json.
LOCK_HASH=$(node -e "const fs=require('node:fs'),c=require('node:crypto');process.stdout.write(c.createHash('sha256').update(fs.readFileSync('package-lock.json')).digest('hex'))")
INSTALLED_HASH=$(cat node_modules/.install-lock 2>/dev/null || true)
if [ "$LOCK_HASH" != "$INSTALLED_HASH" ]; then
  echo 'Зависимости изменились. Устанавливаем их командой npm ci по файлу package-lock.json.'
  npm ci --prefer-offline --no-audit --no-fund
  printf '%s' "$LOCK_HASH" > node_modules/.install-lock
fi
npm run db:migrate
npm run db:seed
exec npm run dev:docker
