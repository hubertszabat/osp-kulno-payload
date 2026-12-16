import { defineCloudflareConfig } from '@opennextjs/cloudflare'

/**
 * Minimal Cloudflare OpenNext config — no ISR/R2 cache, no Durable Objects.
 * Payload uses only D1 (data) + R2 (media).
 */
export default defineCloudflareConfig({})
