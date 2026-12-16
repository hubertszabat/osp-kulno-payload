/**
 * Import OSP Kulno content (pages + posts + media) into Payload (D1 + R2).
 *
 * Run against remote Cloudflare bindings:
 *   NODE_ENV=production pnpm exec payload run ./scripts/import-osp.ts
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'

import configPromise from '../src/payload.config'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, 'data')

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

async function downloadFile(url: string): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`)
  const buffer = Buffer.from(await res.arrayBuffer())
  const urlPath = new URL(url).pathname
  const filename = path.basename(urlPath) || 'file.bin'
  const mimeType = res.headers.get('content-type') || guessMime(filename)
  return { buffer, filename, mimeType }
}

function guessMime(filename: string): string {
  const ext = path.extname(filename).toLowerCase()
  if (ext === '.png') return 'image/png'
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if (ext === '.webp') return 'image/webp'
  if (ext === '.gif') return 'image/gif'
  return 'application/octet-stream'
}

async function main() {
  const config = await configPromise
  const payload = await getPayload({ config })
  const editorConfig = await editorConfigFactory.default({ config })

  const toLexical = (html: string) => {
    const safe = html?.trim() ? html : '<p></p>'
    // plain text without tags
    const withTags = /<[^>]+>/.test(safe) ? safe : `<p>${safe}</p>`
    return convertHTMLToLexical({
      editorConfig,
      html: withTags,
      JSDOM,
    })
  }

  // Admin user
  const existingUsers = await payload.find({ collection: 'users', limit: 1 })
  let authorId: number | undefined
  if (existingUsers.totalDocs === 0) {
    const user = await payload.create({
      collection: 'users',
      data: {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      },
    })
    authorId = user.id
    payload.logger.info(`Created admin user ${ADMIN_EMAIL}`)
  } else {
    authorId = existingUsers.docs[0].id
    payload.logger.info(`Using existing admin ${existingUsers.docs[0].email}`)
  }

  const mediaCache = new Map<string, number>()

  async function ensureMedia(url: string | null | undefined, alt: string): Promise<number | undefined> {
    if (!url) return undefined
    if (mediaCache.has(url)) return mediaCache.get(url)
    const { buffer, filename, mimeType } = await downloadFile(url)
    const doc = await payload.create({
      collection: 'media',
      data: { alt },
      file: {
        data: buffer,
        mimetype: mimeType,
        name: filename,
        size: buffer.length,
      },
    })
    mediaCache.set(url, doc.id)
    payload.logger.info(`Uploaded media ${filename} → #${doc.id}`)
    return doc.id
  }

  const pages: OspPage[] = JSON.parse(fs.readFileSync(path.join(dataDir, 'pages.json'), 'utf8'))
  const posts: OspPost[] = JSON.parse(fs.readFileSync(path.join(dataDir, 'posts.json'), 'utf8'))

  for (const page of pages) {
    if (page.slug === 'home') continue // homepage is hardcoded in frontend

    const existing = await payload.find({
      collection: 'pages',
      where: { slug: { equals: page.slug } },
      limit: 1,
    })

    const coverId = await ensureMedia(page.cover_url, page.title)
    const data = {
      title: page.title,
      slug: page.slug,
      description: page.excerpt || undefined,
      image: coverId,
      content: toLexical(pageHtml(page)),
      seo: {
        title: page.seo_title || `${page.title} — OSP Kulno`,
        description:
          page.seo_description ||
          page.excerpt ||
          `${page.title} — Ochotnicza Straż Pożarna w Kulnie.`,
        image: coverId,
      },
    }

    if (existing.docs[0]) {
      await payload.update({
        collection: 'pages',
        id: existing.docs[0].id,
        data,
      })
      payload.logger.info(`Updated page /${page.slug}`)
    } else {
      await payload.create({ collection: 'pages', data })
      payload.logger.info(`Created page /${page.slug}`)
    }
  }

  for (const post of posts) {
    const existing = await payload.find({
      collection: 'posts',
      where: { slug: { equals: post.slug } },
      limit: 1,
    })

    const coverId = await ensureMedia(post.cover_url, post.title)
    const galleryIds: { image: number }[] = []
    for (let i = 0; i < (post.gallery || []).length; i++) {
      const gUrl = post.gallery![i]
      const alt = post.gallery_alt?.[i] || `${post.title} — zdjęcie ${i + 1}`
      const id = await ensureMedia(gUrl, alt)
      if (id) galleryIds.push({ image: id })
    }

    const data = {
      title: post.title,
      slug: post.slug,
      status: post.status === 'published' ? ('published' as const) : ('draft' as const),
      publishedAt: post.published_at || new Date().toISOString(),
      excerpt: post.excerpt || undefined,
      cover: coverId,
      content: toLexical(post.content || '<p></p>'),
      gallery: galleryIds,
      author: authorId,
      seo: {
        title: post.seo_title || `${post.title} — OSP Kulno`,
        description: post.seo_description || post.excerpt || post.title,
        image: coverId,
      },
    }

    if (existing.docs[0]) {
      await payload.update({
        collection: 'posts',
        id: existing.docs[0].id,
        data,
      })
      payload.logger.info(`Updated post /aktualnosci/${post.slug}`)
    } else {
      await payload.create({ collection: 'posts', data })
      payload.logger.info(`Created post /aktualnosci/${post.slug}`)
    }
  }

  payload.logger.info('Import complete.')
  payload.logger.info(`Admin: ${ADMIN_EMAIL} / (password from SEED_ADMIN_PASSWORD or default)`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
