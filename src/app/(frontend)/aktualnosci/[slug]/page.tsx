import { RichText } from '@payloadcms/richtext-lexical/react'
import { ArrowLeft, Calendar, User } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Gallery } from '@/components/Gallery'
import { getCachedPostBySlug } from '@/lib/cached-content'
import { getGalleryItems, getMediaUrl } from '@/lib/media'
import { SITE_NAME, SITE_URL } from '@/lib/site'

type Args = {
  params: Promise<{ slug: string }>
}

export const revalidate = false // until Payload on-demand revalidation

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const post = await getCachedPostBySlug(slug)
  if (!post) return { title: 'Nie znaleziono wpisu' }

  const title = post.seo?.title?.trim() || `${post.title} — ${SITE_NAME}`
  const description = post.seo?.description?.trim() || post.excerpt || `${post.title} — aktualność OSP Kulno.`
  const image = getMediaUrl(post.seo?.image) || getMediaUrl(post.cover) || `${SITE_URL}/og-default.jpg`
  const url = `${SITE_URL}/aktualnosci/${slug}`

  return {
    title,
    description,
    openGraph: {
      title: post.seo?.title?.trim() || post.title,
      description,
      url,
      type: 'article',
      siteName: SITE_NAME,
      images: [{ url: image }],
      publishedTime: post.publishedAt || undefined,
      modifiedTime: post.updatedAt || undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.seo?.title?.trim() || post.title,
      description,
      images: [image],
    },
    alternates: { canonical: url },
  }
}

export default async function PostPage({ params }: Args) {
  const { slug } = await params
  const post = await getCachedPostBySlug(slug)
  if (!post) notFound()

  const coverUrl = getMediaUrl(post.cover)
  const gallery = getGalleryItems(post.gallery)
  const author =
    post.author && typeof post.author === 'object' && 'email' in post.author
      ? post.author.email
      : null

  return (
    <article className="mx-auto max-w-6xl px-4 py-16">
      <Link
        href="/aktualnosci"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Wróć do aktualności
      </Link>
      {coverUrl ? (
        <img src={coverUrl} alt={post.title} className="mb-6 aspect-video w-full rounded-xl object-cover" />
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tracking-wider text-muted-foreground uppercase">
        {(post.publishedAt || post.createdAt) && (
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <time dateTime={(post.publishedAt ?? post.createdAt) as string}>
              {new Date((post.publishedAt ?? post.createdAt) as string).toLocaleDateString('pl-PL', {
                dateStyle: 'long',
              })}
            </time>
          </span>
        )}
        {author ? (
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" /> {author}
          </span>
        ) : null}
      </div>
      <h1 className="mt-2 text-4xl font-bold">{post.title}</h1>
      {post.excerpt ? <p className="mt-3 text-lg text-muted-foreground">{post.excerpt}</p> : null}
      {post.content ? (
        <div className="prose prose-neutral mt-8 max-w-none leading-relaxed">
          <RichText data={post.content} />
        </div>
      ) : null}
      {gallery.length > 0 ? (
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="mb-4 text-xl font-semibold tracking-wider text-muted-foreground uppercase">
            Galeria
          </h2>
          <Gallery images={gallery.map((g) => g.url)} alts={gallery.map((g) => g.alt)} />
        </section>
      ) : null}
    </article>
  )
}
