/**
 * Wipe ALL CMS content on production, then import OSP data 1:1.
 * Usage: pnpm exec tsx scripts/wipe-and-import-osp.ts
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
  cover_url?: string | null
  published?: boolean | null
  page_type?: string | null
  seo_title?: string | null
  seo_description?: string | null
  blocks?: { type: string; html?: string; url?: string; alt?: string; caption?: string }[] | null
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
  created_at?: string | null
  updated_at?: string | null
  status?: string | null
  seo_title?: string | null
  seo_description?: string | null
  seo_keywords?: string | null
}

function pageHtml(page: OspPage): string {
  const fromBlocks = (page.blocks || [])
    .filter((b) => b.type === 'editor' && b.html)
    .map((b) => b.html as string)
    .join('')
  return fromBlocks || page.content || `<p></p>`
}

/** Better HTML → Lexical preserving <strong>/<em>/<br> within paragraphs. */
function htmlToLexical(html: string) {
  const cleaned = (html || '')
    .replace(/\r/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim() || '<p></p>'

  // Split into block-level chunks
  const blocks = cleaned
    .split(/<\/(?:p|div|h[1-6]|li)>/i)
    .map((chunk) =>
      chunk
        .replace(/<(?:p|div|h[1-6]|li)[^>]*>/gi, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .trim(),
    )
    .filter(Boolean)

  const paragraphs = blocks.length ? blocks : [cleaned.replace(/<[^>]+>/g, '')]

  const children = paragraphs.map((block) => {
    const textChildren: any[] = []
    // tokenize strong/em/text
    const re = /<(strong|b|em|i)>([\s\S]*?)<\/\1>|([^<]+)|<[^>]+>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(block)) !== null) {
      if (m[1]) {
        const tag = m[1].toLowerCase()
        const format = tag === 'strong' || tag === 'b' ? 1 : tag === 'em' || tag === 'i' ? 2 : 0
        const inner = m[2].replace(/<[^>]+>/g, '')
        if (!inner) continue
        // handle newlines inside
        for (const [i, line] of inner.split('\n').entries()) {
          if (i > 0) textChildren.push({ type: 'linebreak', version: 1 })
          if (line) {
            textChildren.push({
              type: 'text',
              text: line,
              detail: 0,
              format,
              mode: 'normal',
              style: '',
              version: 1,
            })
          }
        }
      } else if (m[3]) {
        for (const [i, line] of m[3].split('\n').entries()) {
          if (i > 0) textChildren.push({ type: 'linebreak', version: 1 })
          if (line) {
            textChildren.push({
              type: 'text',
              text: line,
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              version: 1,
            })
          }
        }
      }
    }
    if (!textChildren.length) {
      textChildren.push({
        type: 'text',
        text: block.replace(/<[^>]+>/g, ''),
        detail: 0,
        format: 0,
        mode: 'normal',
        style: '',
        version: 1,
      })
    }
    return {
      type: 'paragraph',
      format: '',
      indent: 0,
      version: 1,
      children: textChildren,
      direction: 'ltr' as const,
      textFormat: 0,
      textStyle: '',
    }
  })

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

async function deleteAll(collection: string, token: string) {
  let deleted = 0
  while (true) {
    const list = await api(`/${collection === 'media' ? 'api/media' : `api/${collection}`}?limit=100&depth=0`, {}, token)
    const docs = list.docs || []
    if (!docs.length) break
    for (const doc of docs) {
      await api(`/api/${collection}/${doc.id}`, { method: 'DELETE' }, token)
      deleted++
      console.log(`  deleted ${collection} #${doc.id}`)
    }
  }
  console.log(`Wiped ${collection}: ${deleted}`)
}

async function main() {
  // Refresh export from local scripts/data (caller should refresh) or /tmp
  const dataDir = path.join(__dirname, 'data')
  for (const name of ['pages.json', 'posts.json']) {
    const src = `/tmp/osp-${name}`
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dataDir, name))
  }

  console.log('Target:', BASE)
  const login = await api('/api/users/login', {
    method: 'POST',
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  const token = login.token as string
  console.log('Logged in as', ADMIN_EMAIL)

  console.log('\n=== WIPE ===')
  // posts first (refs media), then pages, then media
  await deleteAll('posts', token)
  await deleteAll('pages', token)
  await deleteAll('media', token)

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
    console.log(`  media ${filename} → #${id}`)
    return id
  }

  const pages: OspPage[] = JSON.parse(fs.readFileSync(path.join(dataDir, 'pages.json'), 'utf8'))
  const posts: OspPost[] = JSON.parse(fs.readFileSync(path.join(dataDir, 'posts.json'), 'utf8'))

  console.log('\n=== IMPORT PAGES (1:1) ===')
  for (const page of pages) {
    // Import ALL pages including home (CMS mirror of OSP)
    const coverId = await ensureMedia(page.cover_url, page.title)
    const data = {
      title: page.title,
      slug: page.slug,
      description: page.excerpt || undefined,
      image: coverId,
      content: htmlToLexical(pageHtml(page)),
      seo: {
        title: page.seo_title || page.title,
        description: page.seo_description || page.excerpt || page.title,
        image: coverId,
      },
    }
    await api('/api/pages', { method: 'POST', body: JSON.stringify(data) }, token)
    console.log(`  page /${page.slug}`)
  }

  const me = await api('/api/users/me', {}, token)
  const authorId = me.user?.id ?? me.id

  console.log('\n=== IMPORT POSTS (1:1) ===')
  for (const post of posts) {
    const coverId = await ensureMedia(post.cover_url, post.title)
    const gallery: { image: number }[] = []
    for (let i = 0; i < (post.gallery || []).length; i++) {
      const alt = post.gallery_alt?.[i] || `${post.title} — zdjęcie ${i + 1}`
      const id = await ensureMedia(post.gallery![i], alt)
      if (id) gallery.push({ image: id })
    }
    const data = {
      title: post.title,
      slug: post.slug,
      status: post.status === 'published' ? 'published' : 'draft',
      publishedAt: post.published_at || post.created_at || new Date().toISOString(),
      excerpt: post.excerpt || undefined,
      cover: coverId,
      content: htmlToLexical(post.content || ''),
      gallery,
      author: authorId,
      seo: {
        title: post.seo_title || post.title,
        description: post.seo_description || post.excerpt || post.title,
        image: coverId,
      },
    }
    await api('/api/posts', { method: 'POST', body: JSON.stringify(data) }, token)
    console.log(`  post /aktualnosci/${post.slug} (gallery ${gallery.length})`)
  }

  // Verify
  const p = await api('/api/pages?limit=50', {}, token)
  const t = await api('/api/posts?limit=50', {}, token)
  const m = await api('/api/media?limit=50', {}, token)
  console.log('\n=== RESULT ===')
  console.log('pages:', p.totalDocs, (p.docs || []).map((d: any) => d.slug).join(', '))
  console.log('posts:', t.totalDocs, (t.docs || []).map((d: any) => d.slug).join(', '))
  console.log('media:', m.totalDocs)
  console.log('Done.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
