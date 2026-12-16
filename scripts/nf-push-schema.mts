/**
 * One-shot Postgres schema sync for Northflank first boot.
 * Payload skips drizzle push when NODE_ENV=production (next start),
 * so this runs under NODE_ENV=development before the server starts.
 */
process.env.NODE_ENV = 'development'
process.env.PAYLOAD_PUSH_SCHEMA = 'true'

const { getPayload } = await import('payload')
const { default: config } = await import('../src/payload.config.ts')

const payload = await getPayload({ config })
console.log('[nf-push] schema ready; collections:', Object.keys(payload.collections).join(', '))
await payload.destroy()
console.log('[nf-push] done')
process.exit(0)
