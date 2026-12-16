import { revalidatePath, revalidateTag } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionSlug,
} from 'payload'

import { PUBLIC_SITE_URL } from '@/lib/site'

/** Cache tags used by the public frontend. */
export const CACHE_TAGS = {
  site: 'cms',
  posts: 'posts',
  pages: 'pages',
  menu: 'menu',
  albums: 'albums',
} as const

/** Workers Caching tags on ospkulno.pl (must match front src/lib/cf-cache.ts). */
const FRONT_TAGS = {
  site: 'osp',
  posts: 'osp-posts',
  pages: 'osp-pages',
  menu: 'osp-menu',
  albums: 'osp-albums',
} as const

function safeRevalidate(fn: () => void) {
  try {
    fn()
  } catch (err) {
    // During `payload migrate` / CLI there is no Next request context.
    console.warn('[revalidate]', err instanceof Error ? err.message : err)
  }
}

function frontTagsForCollection(collection?: string): string[] {
  const tags = new Set<string>([FRONT_TAGS.site, FRONT_TAGS.menu])
  if (collection === 'posts' || collection === 'media') {
    tags.add(FRONT_TAGS.posts)
    tags.add(FRONT_TAGS.pages)
    tags.add(FRONT_TAGS.albums)
  }
  if (collection === 'pages') tags.add(FRONT_TAGS.pages)
  if (collection === 'albums') {
    tags.add(FRONT_TAGS.albums)
    tags.add(FRONT_TAGS.posts)
  }
  if (collection === 'menu-items' || collection === 'site' || collection === 'seo') {
    tags.add(FRONT_TAGS.menu)
  }
  if (!collection) {
    tags.add(FRONT_TAGS.posts)
    tags.add(FRONT_TAGS.pages)
    tags.add(FRONT_TAGS.albums)
  }
  return [...tags]
}

/** Purge Cloudflare Workers Caching on the public TanStack front. */
export async function purgeFrontCache(options?: {
  collection?: string
  slug?: string | null
  /** Wipe all HTML/edge entries — use from admin “Wyczyść cache” button. */
  purgeEverything?: boolean
}): Promise<{ ok: boolean; status: number; body: string }> {
  const secret = process.env.FRONT_PURGE_SECRET || process.env.CACHE_PURGE_SECRET
  if (!secret) {
    console.warn('[revalidate] FRONT_PURGE_SECRET missing — skip front cache purge')
    return { ok: false, status: 503, body: 'FRONT_PURGE_SECRET missing' }
  }

  const base = (process.env.FRONT_PURGE_URL || PUBLIC_SITE_URL).replace(/\/$/, '')
  const url = `${base}/api/cache-purge`
  const tags = frontTagsForCollection(options?.collection)
  const purgeEverything = Boolean(options?.purgeEverything)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        purgeEverything
          ? { purgeEverything: true }
          : {
              tags,
              collection: options?.collection,
              slug: options?.slug ?? null,
            },
      ),
    })
    const text = await res.text().catch(() => '')
    if (!res.ok) {
      console.warn(`[revalidate] front purge ${res.status}: ${text.slice(0, 200)}`)
    }
    return { ok: res.ok, status: res.status, body: text }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.warn('[revalidate] front purge failed', msg)
    return { ok: false, status: 500, body: msg }
  }
}

export function revalidateCms(options?: {
  collection?: CollectionSlug | string
  slug?: string | null
}) {
  safeRevalidate(() => {
    revalidateTag(CACHE_TAGS.site, { expire: 0 })
    revalidatePath('/', 'layout')

    const collection = options?.collection
    const slug = options?.slug

    if (collection === 'posts') {
      revalidateTag(CACHE_TAGS.posts, { expire: 0 })
      revalidatePath('/')
      revalidatePath('/aktualnosci')
      if (slug) revalidatePath(`/aktualnosci/${slug}`)
    }

    if (collection === 'albums') {
      revalidateTag(CACHE_TAGS.albums, { expire: 0 })
      revalidatePath('/galeria')
      if (slug) revalidatePath(`/galeria/${slug}`)
    }

    if (collection === 'pages') {
      revalidateTag(CACHE_TAGS.pages, { expire: 0 })
      if (slug) {
        if (slug === 'home') revalidatePath('/')
        else revalidatePath(`/${slug}`)
      } else {
        revalidatePath('/o-nas')
        revalidatePath('/historia')
        revalidatePath('/kontakt')
      }
    }

    if (collection === 'menu-items' || collection === 'site' || collection === 'seo') {
      revalidateTag(CACHE_TAGS.menu, { expire: 0 })
      revalidatePath('/', 'layout')
    }

    if (collection === 'media') {
      revalidateTag(CACHE_TAGS.posts, { expire: 0 })
      revalidateTag(CACHE_TAGS.pages, { expire: 0 })
      revalidatePath('/')
      revalidatePath('/aktualnosci')
    }
  })

  // Fire-and-forget purge of public site edge cache
  void purgeFrontCache({
    collection: options?.collection,
    slug: options?.slug,
  })
}

export const revalidateAfterChange: CollectionAfterChangeHook = ({
  doc,
  collection,
}) => {
  revalidateCms({
    collection: collection.slug,
    slug: typeof doc?.slug === 'string' ? doc.slug : null,
  })
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  collection,
}) => {
  revalidateCms({
    collection: collection.slug,
    slug: typeof doc?.slug === 'string' ? doc.slug : null,
  })
  return doc
}

/** Call from Global afterChange hooks. */
export function revalidateGlobals(slug: 'site' | 'seo' | string) {
  revalidateCms({ collection: slug })
}
