/**
 * Replace blurry hero images (upscaled 400×300) with sharp Sony 1920×1080 team photo.
 */
import fs from 'fs'
import path from 'path'

const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'
const FILE = process.env.HERO_FILE || '/tmp/kulno-doc/hero/druzyna-hero.webp'
const STRONY_FOLDER = 5

async function login() {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const data = (await res.json()) as { token?: string }
  if (!res.ok || !data.token) throw new Error(JSON.stringify(data))
  return data.token
}

async function main() {
  const token = await login()
  const buf = fs.readFileSync(FILE)
  const name = path.basename(FILE)
  const form = new FormData()
  form.append('file', new Blob([buf], { type: 'image/webp' }), name)
  form.append(
    '_payload',
    JSON.stringify({
      alt: 'Drużyna OSP Kulno na zawodach sportowo-pożarniczych, 2015 r. — zdjęcie wysokiej jakości',
      folder: STRONY_FOLDER,
    }),
  )
  const up = await fetch(`${BASE}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${token}` },
    body: form,
  })
  const upData = (await up.json()) as { doc?: { id: number; width?: number; height?: number } }
  if (!up.ok || !upData.doc?.id) throw new Error(JSON.stringify(upData))
  const heroId = upData.doc.id
  console.log('uploaded hero', heroId, upData.doc.width, 'x', upData.doc.height)

  for (const slug of ['home', 'o-nas', 'historia']) {
    const find = await fetch(
      `${BASE}/api/pages?where[slug][equals]=${slug}&limit=1&depth=0`,
      { headers: { Authorization: `JWT ${token}` } },
    )
    const found = (await find.json()) as {
      docs?: { id: number; layout?: { blockType?: string; image?: unknown }[] }[]
    }
    const page = found.docs?.[0]
    if (!page?.layout) {
      console.warn('skip', slug)
      continue
    }
    const layout = structuredClone(page.layout)
    let changed = 0
    for (const block of layout) {
      if (block.blockType === 'hero') {
        block.image = heroId
        changed++
      }
    }
    if (!changed) {
      console.log(slug, 'no hero block')
      continue
    }
    const patch: Record<string, unknown> = { layout }
    // Keep SEO OG sharp too for these pages
    if (slug === 'home' || slug === 'o-nas' || slug === 'historia') {
      const cur = await fetch(`${BASE}/api/pages/${page.id}?depth=0`, {
        headers: { Authorization: `JWT ${token}` },
      })
      const doc = (await cur.json()) as { seo?: Record<string, unknown> }
      patch.seo = { ...(doc.seo || {}), image: heroId }
    }
    const res = await fetch(`${BASE}/api/pages/${page.id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `JWT ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patch),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(`${slug}: ${JSON.stringify(data).slice(0, 400)}`)
    console.log('patched', slug, 'hero →', heroId)
  }

  // Global OG default
  await fetch(`${BASE}/api/globals/seo`, {
    method: 'POST',
    headers: {
      Authorization: `JWT ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ defaultOgImage: heroId }),
  })
  console.log('global OG →', heroId)
  console.log('done')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
