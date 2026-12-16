import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { getCachedPageBySlug } from '@/lib/cached-content'
import { getMedia, getMediaUrl } from '@/lib/media'
import { SITE_NAME, SITE_URL } from '@/lib/site'

const RESERVED = new Set(['aktualnosci', 'o-nas', 'historia', 'kontakt', 'admin', 'api'])

type Args = {
  params: Promise<{ slug: string }>
}

export const revalidate = false // until Payload on-demand revalidation

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  if (RESERVED.has(slug)) return {}
  const page = await getCachedPageBySlug(slug)
  if (!page) return { title: 'Nie znaleziono strony' }

  const seoImage = getMediaUrl(page.seo?.image) || getMediaUrl(page.image) || `${SITE_URL}/og-default.jpg`
  const title = page.seo?.title || `${page.title} — ${SITE_NAME}`
  const description = page.seo?.description || page.description || undefined

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: seoImage }],
      url: `${SITE_URL}/${slug}`,
      siteName: SITE_NAME,
    },
    alternates: { canonical: `${SITE_URL}/${slug}` },
  }
}

export default async function PageBySlug({ params }: Args) {
  const { slug } = await params

  if (slug === 'aktualnosci') redirect('/aktualnosci')
  if (slug === 'o-nas') redirect('/o-nas')
  if (slug === 'historia') redirect('/historia')
  if (slug === 'kontakt') redirect('/kontakt')
  if (RESERVED.has(slug)) notFound()

  const page = await getCachedPageBySlug(slug)
  if (!page) notFound()

  const image = getMedia(page.image)
  const imageUrl = getMediaUrl(page.image)

  return (
    <article className="mx-auto max-w-6xl px-4 py-12">
      {imageUrl ? (
        <img
          alt={image?.alt || page.title}
          className="mb-8 aspect-[16/7] w-full rounded-xl border border-border object-cover"
          src={imageUrl}
        />
      ) : null}
      <h1 className="text-4xl font-bold">{page.title}</h1>
      {page.description ? <p className="mt-3 text-lg text-muted-foreground">{page.description}</p> : null}
      {page.content ? (
        <div className="prose prose-neutral mt-8 max-w-none">
          <RichText data={page.content} />
        </div>
      ) : null}
    </article>
  )
}
