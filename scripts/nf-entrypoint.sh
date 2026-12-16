#!/bin/sh
set -eu

cd /app

if [ "${PAYLOAD_PUSH_SCHEMA:-}" = "true" ]; then
  echo "[nf-entrypoint] Pushing Payload Postgres schema…"
  NODE_ENV=development node ./node_modules/tsx/dist/cli.mjs ./scripts/nf-push-schema.mts
  echo "[nf-entrypoint] Schema push finished"
fi

exec env NODE_ENV=production node node_modules/next/dist/bin/next start -H 0.0.0.0 -p 3000
