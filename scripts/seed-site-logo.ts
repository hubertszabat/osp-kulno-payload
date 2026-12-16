/**
 * Upload OSP logo to Payload media and set Globals → Site.logo
 * Usage: PAYLOAD_URL=https://cms.ospkulno.pl pnpm exec tsx scripts/seed-site-logo.ts
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'
const LOGO = path.resolve(__dirname, '../../osp-kulno-pl/public/favicon.png')

async function main() {
  console.log('BASE', BASE, 'logo', LOGO)
  if (!fs.existsSync(LOGO)) throw new Error(`Missing logo file: ${LOGO}`)

  const loginRes = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const login = (await loginRes.json()) as { token?: string }
  if (!login.token) throw new Error(`login failed: ${JSON.stringify(login)}`)
  const token = login.token

  const buf = fs.readFileSync(LOGO)
  const form = new FormData()
  form.append('file', new Blob([buf], { type: 'image/png' }), 'osp-kulno-logo.png')
  form.append('_payload', JSON.stringify({ alt: 'Logo OSP Kulno' }))

  const up = await fetch(`${BASE}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${token}` },
    body: form,
  })
  const media = (await up.json()) as { doc?: { id: number; url?: string } }
  if (!up.ok || !media.doc?.id) throw new Error(`upload: ${JSON.stringify(media)}`)
  console.log('uploaded media', media.doc.id, media.doc.url)

  // Payload globals update: POST /api/globals/:slug
  const patch = await fetch(`${BASE}/api/globals/site`, {
    method: 'POST',
    headers: {
      Authorization: `JWT ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ logo: media.doc.id }),
  })
  const site = await patch.json()
  if (!patch.ok) throw new Error(`site update: ${JSON.stringify(site)}`)
  console.log('site updated')

  const check = await fetch(`${BASE}/api/globals/site?depth=1`)
  const g = (await check.json()) as { logo?: { url?: string } | null }
  const url = typeof g.logo === 'object' && g.logo ? g.logo.url : null
  console.log('public logo:', url ? `${BASE}${url.startsWith('/') ? url : `/${url}`}` : url)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
