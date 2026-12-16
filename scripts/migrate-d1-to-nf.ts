/**
 * Import content snapshot from live CF CMS (scripts/data/migrate-d1/*.json)
 * into Northflank Payload via REST API.
 *
 * Prereq: create first admin user in /admin, then:
 *   PAYLOAD_URL=https://… SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… pnpm exec tsx scripts/migrate-d1-to-nf.ts
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA = path.join(__dirname, 'data/migrate-d1')
const BASE = (process.env.PAYLOAD_URL || 'https://http--osp-kulno-payload--pjd4w4s6c7r6.code.run').replace(
  /\/$/,
  '',
)
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'hubert.szabat@gmail.com'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || ''

if (!ADMIN_PASSWORD) {
  console.error('Set SEED_ADMIN_PASSWORD')
  process.exit(1)
}

function load<T = any>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'))
}

function stripMeta<T extends Record<string, any>>(doc: T, keepId = false): Partial<T> {
  const out = { ...doc }
  delete (out as any).updatedAt
  delete (out as any).createdAt
  delete (out as any).sizes
  delete (out as any).thumbnailURL
  if (!keepId) delete (out as any).id
  return out
}

function mediaRef(value: unknown): number | null {
  if (value == null) return null
  if (typeof value === 'number') return value
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return Number((value as { id: number }).id)
  }
  return null
}

function rewriteLayout(layout: any[] | null | undefined, idMap: Map<number, number>) {
  if (!Array.isArray(layout)) return layout
  return layout.map((block) => {
    const b = { ...block }
    if (b.image) {
      const old = mediaRef(b.image)
      b.image = old != null && idMap.has(old) ? idMap.get(old)! : mediaRef(b.image)
    }
    if (Array.isArray(b.items)) {
      b.items = b.items.map((it: any) => {
        const item = { ...it }
        if (item.image) {
          const old = mediaRef(item.image)
          item.image = old != null && idMap.has(old) ? idMap.get(old)! : mediaRef(item.image)
        }
        return item
      })
    }
    return b
  })
}

async function login(): Promise<string> {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  const data = await res.json()
  if (!res.ok || !data.token) {
    throw new Error(`login failed: ${res.status} ${JSON.stringify(data)}`)
  }
  return data.token as string
}

async function api(token: string, method: string, pathName: string, body?: unknown) {
  const res = await fetch(`${BASE}${pathName}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `JWT ${token}`,
    },
    body: body == null ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    data = { raw: text }
  }
  if (!res.ok) {
    throw new Error(`${method} ${pathName} -> ${res.status}: ${text.slice(0, 500)}`)
  }
  return data
}

async function ensureMedia(
  token: string,
  doc: any,
  idMap: Map<number, number>,
): Promise<void> {
  const oldId = doc.id as number
  // Prefer registering existing R2 object metadata without re-upload.
  const payload = stripMeta(doc, false)
  delete (payload as any).url
  delete (payload as any).thumbnailURL
  delete (payload as any)._objectKey
  delete (payload as any).folder // folders recreated later / optional
  ;(payload as any).prefix = doc.prefix || undefined

  // Create via API without file — storage-s3 may still require a file.
  // Fallback: download from old CMS and re-upload.
  const oldUrl =
    typeof doc.url === 'string'
      ? doc.url.startsWith('http')
        ? doc.url
        : `https://cms.ospkulno.pl${doc.url}`
      : null

  if (!oldUrl) {
    console.warn('skip media without url', oldId, doc.filename)
    return
  }

  const fileRes = await fetch(oldUrl)
  if (!fileRes.ok) {
    console.warn('download failed', oldId, oldUrl, fileRes.status)
    return
  }
  const buf = Buffer.from(await fileRes.arrayBuffer())
  const form = new FormData()
  form.append(
    'file',
    new Blob([buf], { type: doc.mimeType || 'application/octet-stream' }),
    doc.filename || `file-${oldId}`,
  )
  form.append(
    '_payload',
    JSON.stringify({
      alt: doc.alt || doc.filename,
      prefix: doc.prefix || undefined,
    }),
  )

  const res = await fetch(`${BASE}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${token}` },
    body: form,
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(`media create ${oldId}: ${res.status} ${JSON.stringify(data).slice(0, 400)}`)
  }
  idMap.set(oldId, data.doc.id)
  console.log('media', oldId, '->', data.doc.id, doc.filename)
}

async function main() {
  console.log('target', BASE)
  const token = await login()
  const idMap = new Map<number, number>()

  const media = load<{ docs: any[] }>('media.json')
  // Upload smaller / older first so relations resolve; keep original order by id asc
  const mediaDocs = [...media.docs].sort((a, b) => a.id - b.id)
  for (const doc of mediaDocs) {
    await ensureMedia(token, doc, idMap)
  }

  const pages = load<{ docs: any[] }>('pages.json')
  for (const doc of [...pages.docs].sort((a, b) => a.id - b.id)) {
    const body: any = stripMeta(doc)
    body.layout = rewriteLayout(doc.layout, idMap)
    if (body.image) body.image = idMap.get(mediaRef(body.image)!) ?? mediaRef(body.image)
    if (body.seo?.image) {
      const old = mediaRef(body.seo.image)
      body.seo = {
        ...body.seo,
        image: old != null && idMap.has(old) ? idMap.get(old) : mediaRef(body.seo.image),
      }
    }
    const created = await api(token, 'POST', '/api/pages', body)
    console.log('page', doc.slug, '->', created.doc?.id)
  }

  const posts = load<{ docs: any[] }>('posts.json')
  for (const doc of [...posts.docs].sort((a, b) => a.id - b.id)) {
    const body: any = stripMeta(doc)
    if (body.image) body.image = idMap.get(mediaRef(body.image)!) ?? mediaRef(body.image)
    if (Array.isArray(body.gallery)) {
      body.gallery = body.gallery.map((g: any) => {
        const old = mediaRef(g)
        return old != null && idMap.has(old) ? idMap.get(old) : mediaRef(g)
      })
    }
    if (body.seo?.image) {
      const old = mediaRef(body.seo.image)
      body.seo = {
        ...body.seo,
        image: old != null && idMap.has(old) ? idMap.get(old) : mediaRef(body.seo.image),
      }
    }
    const created = await api(token, 'POST', '/api/posts', body)
    console.log('post', doc.slug, '->', created.doc?.id)
  }

  const albums = load<{ docs: any[] }>('albums.json')
  for (const doc of [...albums.docs].sort((a, b) => a.id - b.id)) {
    const body: any = stripMeta(doc)
    if (body.cover) body.cover = idMap.get(mediaRef(body.cover)!) ?? mediaRef(body.cover)
    if (Array.isArray(body.photos)) {
      body.photos = body.photos.map((p: any) => {
        const photo = typeof p === 'object' && p ? { ...p } : { image: p }
        const old = mediaRef(photo.image ?? photo)
        photo.image = old != null && idMap.has(old) ? idMap.get(old) : mediaRef(photo.image ?? photo)
        delete photo.id
        return photo
      })
    }
    const created = await api(token, 'POST', '/api/albums', body)
    console.log('album', doc.slug, '->', created.doc?.id)
  }

  const menu = load<{ docs: any[] }>('menu-items.json')
  for (const doc of [...menu.docs].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
    const body = stripMeta(doc)
    const created = await api(token, 'POST', '/api/menu-items', body)
    console.log('menu', doc.label, '->', created.doc?.id)
  }

  const site = load<any>('site.json')
  if (!site.errors) {
    const body: any = stripMeta(site)
    if (body.logo) body.logo = idMap.get(mediaRef(body.logo)!) ?? mediaRef(body.logo)
    await api(token, 'POST', '/api/globals/site', body)
    console.log('global site ok')
  }

  const seo = load<any>('seo.json')
  if (!seo.errors) {
    const body: any = stripMeta(seo)
    if (body.defaultOgImage) {
      body.defaultOgImage =
        idMap.get(mediaRef(body.defaultOgImage)!) ?? mediaRef(body.defaultOgImage)
    }
    await api(token, 'POST', '/api/globals/seo', body)
    console.log('global seo ok')
  }

  console.log('migration finished; media map size', idMap.size)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
