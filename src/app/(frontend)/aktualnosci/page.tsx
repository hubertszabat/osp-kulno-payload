import type { Metadata } from 'next'

import { PostsList } from '@/components/PostsList'
import { getCachedPublishedPosts } from '@/lib/cached-content'
import { getMediaUrl } from '@/lib/media'
import { SITE_NAME, SITE_URL } from '@/lib/site'

export const revalidate = false // until Payload on-demand revalidation

export const metadata: Metadata = {
  title: 'Aktualności',
  description:
    'Aktualności OSP Kulno — relacje z akcji ratowniczo-gaśniczych, ćwiczeń, zawodów sportowo-pożarniczych oraz wydarzeń lokalnych w gminie Kuryłówka.',
  alternates: { canonical: `${SITE_URL}/aktualnosci` },
  openGraph: {
    title: `Aktualności — ${SITE_NAME}`,
    description:
      'Aktualności OSP Kulno — relacje z akcji, ćwiczeń i wydarzeń w gminie Kuryłówka.',
    url: `${SITE_URL}/aktualnosci`,
    siteName: SITE_NAME,
  },
}

export default async function AktualnosciPage() {
  const posts = await getCachedPublishedPosts(100)

  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-4xl font-bold">Aktualności OSP Kulno</h1>
      <p className="mt-4 text-muted-foreground">
        Najnowsze informacje z życia naszej jednostki — relacje z akcji, ćwiczeń, zawodów
        sportowo-pożarniczych i wydarzeń w gminie Kuryłówka.
      </p>
      <PostsList
        posts={posts.map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          coverUrl: getMediaUrl(p.cover),
          publishedAt: p.publishedAt,
          galleryCount: Array.isArray(p.gallery) ? p.gallery.length : 0,
        }))}
      />
    </div>
  )
}
