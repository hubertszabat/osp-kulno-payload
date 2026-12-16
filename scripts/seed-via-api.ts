/**
 * Seed production Payload via REST API (after deploy).
 * Usage: pnpm exec tsx scripts/seed-via-api.ts
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = process.env.PAYLOAD_URL || 'https://payload41.hubert-szabat.workers.dev'
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'hubert.szabat@gmail.com'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'OspKulno2026!'

type OspPage = {
  slug: string
  title: string
  excerpt?: string | null
  content?: string | null
  seo_title?: string | null
  seo_description?: string | null
  cover_url?: string | null
  blocks?: { type: string; html?: string }[] | null
}

type OspPost = {
  slug: string
  title: string
  excerpt?: string | null
  content?: string | null
  cover_url?: string | null
  gallery?: string[] | null
  gallery_alt?: string[] | null
  published_at?: string | null
  status?: string | null
  seo_title?: string | null
  seo_description?: string | null
}

function pageHtml(page: OspPage): string {
  const fromBlocks = (page.blocks || [])
    .filter((b) => b.type === 'editor' && b.html)
    .map((b) => b.html)
    .join('')
  return fromBlocks || page.content || `<p>${page.title}</p>`
}

/** Convert simple HTML into Lexical editor JSON (good enough for OSP content). */
function htmlToLexical(html: string) {
  const withBreaks = (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
  const withoutTags = withBreaks.replace(/<[^>]+>/g, '')
  const decoded = withoutTags
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
  const paragraphs = decoded
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)

  const children =
    paragraphs.length > 0
      ? paragraphs.map((text) => ({
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          children: [
            {
              type: 'text',
              text,
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              version: 1,
            },
          ],
          direction: 'ltr' as const,
          textFormat: 0,
          textStyle: '',
        }))
      : [
          {
            type: 'paragraph',
            format: '',
            indent: 0,
            version: 1,
            children: [],
            direction: 'ltr' as const,
            textFormat: 0,
            textStyle: '',
          },
        ]

  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      children,
      direction: 'ltr' as const,
    },
  }
}

async function api(pathname: string, init: RequestInit = {}, token?: string) {
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `JWT ${token}`)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const res = await fetch(`${BASE}${pathname}`, { ...init, headers })
  const text = await res.text()
  let json: any = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = { raw: text }
  }
  if (!res.ok) {
    throw new Error(`${init.method || 'GET'} ${pathname} → ${res.status}: ${text.slice(0, 800)}`)
  }
  return json
}

async function main() {
  console.log('Target:', BASE)

  // Smoke: homepage
  const home = await fetch(BASE)
  console.log('GET / →', home.status)

  let token: string | undefined
  try {
    const login = await api('/api/users/login', {
      method: 'POST',
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    })
    token = login.token
    console.log('Logged in as', ADMIN_EMAIL)
  } catch (e) {
    console.log('Login failed, creating first user…', String(e).slice(0, 200))
    await api('/api/users/first-register', {
      method: 'POST',
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    }).catch(async () => {
      await api('/api/users', {
        method: 'POST',
        body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
      })
    })
    const login = await api('/api/users/login', {
      method: 'POST',
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    })
    token = login.token
    console.log('Created and logged in as', ADMIN_EMAIL)
  }

  const mediaCache = new Map<string, number>()

  async function ensureMedia(url: string | null | undefined, alt: string): Promise<number | undefined> {
    if (!url) return undefined
    if (mediaCache.has(url)) return mediaCache.get(url)

    const res = await fetch(url)
    if (!res.ok) throw new Error(`Download failed ${url}: ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    const filename = path.basename(new URL(url).pathname) || 'file.bin'
    const mime = res.headers.get('content-type') || 'application/octet-stream'

    const form = new FormData()
    form.append('file', new Blob([buf], { type: mime }), filename)
    form.append('_payload', JSON.stringify({ alt }))

    const created = await api('/api/media', { method: 'POST', body: form }, token)
    const id = created.doc?.id ?? created.id
    mediaCache.set(url, id)
    console.log(`Media ${filename} → #${id}`)
    return id
  }

  const pages: OspPage[] = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'data/pages.json'), 'utf8'),
  )
  const posts: OspPost[] = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'data/posts.json'), 'utf8'),
  )

  for (const page of pages) {
    if (page.slug === 'home') continue
    const coverId = await ensureMedia(page.cover_url, page.title)
    const data = {
      title: page.title,
      slug: page.slug,
      description: page.excerpt || undefined,
      image: coverId,
      content: htmlToLexical(pageHtml(page)),
      seo: {
        title: page.seo_title || `${page.title} — OSP Kulno`,
        description:
          page.seo_description ||
          page.excerpt ||
          `${page.title} — Ochotnicza Straż Pożarna w Kulnie.`,
        image: coverId,
      },
    }

    const existing = await api(
      `/api/pages?where[slug][equals]=${encodeURIComponent(page.slug)}&limit=1`,
      {},
      token,
    )
    if (existing.docs?.[0]) {
      await api(
        `/api/pages/${existing.docs[0].id}`,
        { method: 'PATCH', body: JSON.stringify(data) },
        token,
      )
      console.log('Updated page', page.slug)
    } else {
      await api('/api/pages', { method: 'POST', body: JSON.stringify(data) }, token)
      console.log('Created page', page.slug)
    }
  }

  const me = await api('/api/users/me', {}, token)
  const authorId = me.user?.id ?? me.id

  for (const post of posts) {
    const coverId = await ensureMedia(post.cover_url, post.title)
    const gallery: { image: number }[] = []
    for (let i = 0; i < (post.gallery || []).length; i++) {
      const id = await ensureMedia(
        post.gallery![i],
        post.gallery_alt?.[i] || `${post.title} ${i + 1}`,
      )
      if (id) gallery.push({ image: id })
    }

    const data = {
      title: post.title,
      slug: post.slug,
      status: post.status === 'published' ? 'published' : 'draft',
      publishedAt: post.published_at || new Date().toISOString(),
      excerpt: post.excerpt || undefined,
      cover: coverId,
      content: htmlToLexical(post.content || '<p></p>'),
      gallery,
      author: authorId,
      seo: {
        title: post.seo_title || `${post.title} — OSP Kulno`,
        description: post.seo_description || post.excerpt || post.title,
        image: coverId,
      },
    }

    const existing = await api(
      `/api/posts?where[slug][equals]=${encodeURIComponent(post.slug)}&limit=1`,
      {},
      token,
    )
    if (existing.docs?.[0]) {
      await api(
        `/api/posts/${existing.docs[0].id}`,
        { method: 'PATCH', body: JSON.stringify(data) },
        token,
      )
      console.log('Updated post', post.slug)
    } else {
      await api('/api/posts', { method: 'POST', body: JSON.stringify(data) }, token)
      console.log('Created post', post.slug)
    }
  }

  console.log('\nDone.')
  console.log(`Site:  ${BASE}`)
  console.log(`Admin: ${BASE}/admin`)
  console.log(`Login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
