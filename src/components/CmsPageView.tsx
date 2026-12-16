import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'

import { getMedia, getMediaUrl } from '@/lib/media'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import type { Page } from '@/payload-types'

export function pageMetadata(
  page: Page | null,
  fallback: { title: string; description: string; path: string },
): Metadata {
  const title = page?.seo?.title?.trim() || `${page?.title ?? fallback.title} — ${SITE_NAME}`
  const description =
    page?.seo?.description?.trim() || page?.description?.trim() || fallback.description
  const image = getMediaUrl(page?.seo?.image) || getMediaUrl(page?.image) || `${SITE_URL}/og-default.jpg`
  const url = `${SITE_URL}${fallback.path}`

  return {
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      images: [{ url: image }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    alternates: { canonical: url },
  }
}

export function CmsPageView({
  page,
  fallbackTitle,
  slug,
}: {
  page: Page | null
  fallbackTitle: string
  slug: string
}) {
  const image = getMedia(page?.image)
  const imageUrl = getMediaUrl(page?.image)

  return (
    <article className="mx-auto max-w-6xl px-4 py-12">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={image?.alt || page?.title || fallbackTitle}
          className="mb-8 aspect-[16/7] w-full rounded-xl border border-border object-cover"
        />
      ) : null}
      <h1 className="text-4xl font-bold">{page?.title ?? fallbackTitle}</h1>
      {page?.description ? <p className="mt-3 text-lg text-muted-foreground">{page.description}</p> : null}
      {page?.content ? (
        <div className="prose prose-neutral mt-8 max-w-none">
          <RichText data={page.content} />
        </div>
      ) : !page ? (
        <p className="mt-8 text-muted-foreground">
          Dodaj stronę w panelu Payload → Strony, ze slugiem <code>{slug}</code>.
        </p>
      ) : null}
    </article>
  )
}
