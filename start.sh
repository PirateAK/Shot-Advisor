#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

export APP_PORT="${APP_PORT:-3001}"

if [ -f /usr/local/lib/workshop-devguard.sh ]; then
    source /usr/local/lib/workshop-devguard.sh
    devguard_acquire "${APP_PORT}"
fi

if [ ! -d node_modules ]; then
    npm install
fi

exec npm run dev
