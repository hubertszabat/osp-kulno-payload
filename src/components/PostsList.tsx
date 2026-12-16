'use client'

import { ArrowUpDown, Calendar, Images } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

export type PostListItem = {
  id: number
  slug: string
  title: string
  excerpt?: string | null
  coverUrl?: string | null
  publishedAt?: string | null
  galleryCount: number
}

type SortMode = 'newest' | 'oldest' | 'title'

export function PostsList({ posts }: { posts: PostListItem[] }) {
  const [sort, setSort] = useState<SortMode>('newest')

  const sorted = useMemo(() => {
    const arr = [...posts]
    if (sort === 'newest') {
      arr.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    } else if (sort === 'oldest') {
      arr.sort((a, b) => (a.publishedAt ?? '').localeCompare(b.publishedAt ?? ''))
    } else {
      arr.sort((a, b) => a.title.localeCompare(b.title, 'pl'))
    }
    return arr
  }, [posts, sort])

  if (posts.length === 0) {
    return (
      <p className="mt-8 text-muted-foreground">Brak aktualności. Wkrótce pojawią się tu nowe wpisy.</p>
    )
  }

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <p className="text-sm text-muted-foreground">
          {posts.length} {posts.length === 1 ? 'wpis' : posts.length < 5 ? 'wpisy' : 'wpisów'}
        </p>
        <label className="flex items-center gap-2 text-sm">
          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Sortuj:</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            className="rounded-md border border-input bg-background px-2 py-1.5 text-sm font-medium"
          >
            <option value="newest">Najnowsze</option>
            <option value="oldest">Najstarsze</option>
            <option value="title">Alfabetycznie (A–Z)</option>
          </select>
        </label>
      </div>

      <div className="mt-6 space-y-5">
        {sorted.map((p, idx) => (
          <Link
            key={p.id}
            href={`/aktualnosci/${p.slug}`}
            className="group flex flex-col gap-5 overflow-hidden rounded-xl border border-border bg-card p-4 transition hover:border-primary hover:shadow-md sm:flex-row"
          >
            <div className="flex shrink-0 items-center justify-center sm:w-12">
              <span className="text-3xl leading-none font-extrabold text-muted-foreground/40 tabular-nums transition group-hover:text-primary sm:text-4xl">
                {String(idx + 1).padStart(2, '0')}
              </span>
            </div>
            <div className="relative shrink-0 overflow-hidden rounded-lg bg-muted sm:h-44 sm:w-64">
              {p.coverUrl ? (
                <img
                  src={p.coverUrl}
                  alt={p.title}
                  loading="lazy"
                  className="h-48 w-full object-cover transition duration-300 group-hover:scale-[1.03] sm:h-full sm:w-full"
                />
              ) : (
                <div className="flex h-48 w-full items-center justify-center text-xs text-muted-foreground sm:h-full">
                  Brak zdjęcia
                </div>
              )}
              {p.galleryCount > 0 && (
                <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                  <Images className="h-3 w-3" />
                  {p.galleryCount}{' '}
                  {p.galleryCount === 1 ? 'zdjęcie' : p.galleryCount < 5 ? 'zdjęcia' : 'zdjęć'}
                </span>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col py-1">
              <div className="flex items-center gap-2 text-xs tracking-wider text-muted-foreground uppercase">
                <Calendar className="h-3.5 w-3.5" />
                {p.publishedAt ? (
                  <time dateTime={p.publishedAt}>
                    {new Date(p.publishedAt).toLocaleDateString('pl-PL', { dateStyle: 'long' })}
                  </time>
                ) : null}
              </div>
              <h2 className="mt-2 text-xl leading-snug font-semibold group-hover:text-primary">{p.title}</h2>
              {p.excerpt ? <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.excerpt}</p> : null}
              <span className="mt-auto pt-3 text-sm font-medium text-primary opacity-0 transition group-hover:opacity-100">
                Czytaj dalej →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
