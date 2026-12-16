# Payload CMS (Next.js) for Northflank — Node runtime, Postgres + R2/S3
FROM node:22-bookworm-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates postgresql-client \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable \
  && corepack prepare pnpm@10.28.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# optional patches/
COPY patches ./patches
ENV PNPM_IGNORE_ENGINE=true
RUN pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# Build-time placeholders — real values injected at runtime on Northflank.
# DATABASE_URL must be set so payload.config uses Postgres path (not Wrangler/D1).
ENV PAYLOAD_SECRET=build-time-placeholder-not-used
ENV NEXT_PUBLIC_SITE_URL=https://http--osp-kulno-payload--pjd4w4s6c7r6.code.run
ENV DATABASE_URL=postgresql://build:build@127.0.0.1:5432/payload
ENV PAYLOAD_PUSH_SCHEMA=false
# Stub R2 so generate:importmap / build include @payloadcms/storage-s3 client
# (without these, importMap falls back to R2/local and admin boots blank).
ENV R2_BUCKET=osp-kulno-payload-r2
ENV R2_ACCESS_KEY_ID=build-time
ENV R2_SECRET_ACCESS_KEY=build-time
ENV R2_ENDPOINT=https://07cbdcf5add4dc452ae87c2333022e52.r2.cloudflarestorage.com
ENV R2_REGION=auto
RUN pnpm exec payload generate:importmap || true
RUN pnpm run build

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
WORKDIR /app

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/patches ./patches

USER root
RUN chmod +x /app/scripts/nf-entrypoint.sh
USER nextjs
EXPOSE 3000
# Push Postgres schema once when PAYLOAD_PUSH_SCHEMA=true, then start Next.
# Avoid corepack/pnpm at runtime (nextjs user has no writable home cache).
CMD ["/app/scripts/nf-entrypoint.sh"]
