#!/bin/sh
set -eu

cd /app

if [ "${PAYLOAD_PUSH_SCHEMA:-}" = "true" ]; then
  if [ -z "${DATABASE_URL:-}" ]; then
    echo "[nf-entrypoint] DATABASE_URL missing; cannot push schema" >&2
    exit 1
  fi

  exists="$(psql "$DATABASE_URL" -tAc "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='users'" || true)"
  if [ "$exists" = "1" ]; then
    echo "[nf-entrypoint] Schema already present (users table) — skipping"
  else
    echo "[nf-entrypoint] Applying Payload Postgres schema…"
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f ./scripts/payload-schema.sql
    echo "[nf-entrypoint] Schema applied"
  fi
fi

exec env NODE_ENV=production node node_modules/next/dist/bin/next start -H 0.0.0.0 -p 3000
