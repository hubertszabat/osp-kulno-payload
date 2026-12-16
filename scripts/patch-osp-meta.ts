/**
 * After schema deploy: import OSP menu + patch published/pageType/seo.keywords.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = process.env.PAYLOAD_URL || 'https://payload41.hubert-szabat.workers.dev'
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'hubert.szabat@gmail.com'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'OspKulno2026!'

async function api(pathname: string, init: RequestInit = {}, token?: string) {
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `JWT ${token}`)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const res = await fetch(`${BASE}${pathname}`, { ...init, headers })
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) throw new Error(`${init.method || 'GET'} ${pathname} → ${res.status}: ${text.slice(0, 500)}`)
  return json
}

async function main() {
  const login = await api('/api/users/login', {
    method: 'POST',
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  const token = login.token as string

  // wipe menu
  while (true) {
    const list = await api('/api/menu-items?limit=100', {}, token)
    if (!list.docs?.length) break
    for (const d of list.docs) {
      await api(`/api/menu-items/${d.id}`, { method: 'DELETE' }, token)
    }
  }

  const menu = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/menu.json'), 'utf8')) as any[]
  for (const m of menu) {
    await api(
      '/api/menu-items',
      {
        method: 'POST',
        body: JSON.stringify({
          label: m.label,
          href: m.href,
          location: m.location,
          position: m.position ?? 0,
          visible: m.visible !== false,
        }),
      },
      token,
    )
    console.log('menu', m.location, m.label, m.href)
  }

  const pages = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/pages.json'), 'utf8')) as any[]
  for (const page of pages) {
    const existing = await api(
      `/api/pages?where[slug][equals]=${encodeURIComponent(page.slug)}&limit=1`,
      {},
      token,
    )
    const doc = existing.docs?.[0]
    if (!doc) continue
    await api(
      `/api/pages/${doc.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          published: page.published !== false,
          pageType: page.page_type || 'static',
          description: page.excerpt || doc.description,
          seo: {
            ...(doc.seo || {}),
            title: page.seo_title || doc.seo?.title,
            description: page.seo_description || doc.seo?.description,
          },
        }),
      },
      token,
    )
    console.log('patched page', page.slug)
  }

  const posts = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/posts.json'), 'utf8')) as any[]
  for (const post of posts) {
    const existing = await api(
      `/api/posts?where[slug][equals]=${encodeURIComponent(post.slug)}&limit=1`,
      {},
      token,
    )
    const doc = existing.docs?.[0]
    if (!doc) continue
    await api(
      `/api/posts/${doc.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          seo: {
            ...(doc.seo || {}),
            title: post.seo_title || doc.seo?.title,
            description: post.seo_description || doc.seo?.description,
            keywords: post.seo_keywords || undefined,
          },
        }),
      },
      token,
    )
    console.log('patched post', post.slug, 'keywords=', post.seo_keywords)
  }

  console.log('Done.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
