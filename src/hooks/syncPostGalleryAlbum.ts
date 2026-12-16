import type { CollectionAfterChangeHook, PayloadRequest } from 'payload'

import { formatSlug } from '@/lib/formatSlug'

function mediaId(value: unknown): number | null {
  if (value == null) return null
  if (typeof value === 'object' && value !== null && 'id' in value) {
    const id = (value as { id: unknown }).id
    return typeof id === 'number' ? id : null
  }
  if (typeof value === 'number') return value
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value)
  return null
}

function galleryImageIds(
  gallery: { image?: unknown }[] | null | undefined,
): number[] {
  if (!Array.isArray(gallery)) return []
  return gallery.map((row) => mediaId(row?.image)).filter((id): id is number => id != null)
}

/**
 * When „Pokaż w Galerii” is on — upsert album from post gallery photos.
 * When off — unpublish linked album (keeps data, hides from /galeria).
 */
export const syncPostGalleryAlbum: CollectionAfterChangeHook = async ({
  doc,
  req,
}) => {
  if ((req.context as { skipAlbumSync?: boolean } | undefined)?.skipAlbumSync) {
    return doc
  }

  const postId = doc.id as number
  const show = Boolean(doc.showInGallery)
  const photoIds = galleryImageIds(doc.gallery as { image?: unknown }[] | undefined)
  let albumId = mediaId(doc.relatedAlbum)

  // Prefer album already linked by relatedPost
  if (!albumId) {
    const found = await req.payload.find({
      collection: 'albums',
      where: { relatedPost: { equals: postId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    albumId = found.docs[0]?.id ?? null
  }

  if (!show) {
    if (albumId != null) {
      await req.payload.update({
        collection: 'albums',
        id: albumId,
        data: { published: false },
        overrideAccess: true,
        context: { skipAlbumSync: true },
        req,
      })
    }
    return doc
  }

  if (photoIds.length === 0) {
    req.payload.logger.warn(
      `Post ${postId}: „Pokaż w Galerii” włączone, ale brak zdjęć w galerii — album nie został utworzony.`,
    )
    return doc
  }

  const publishedAt = doc.publishedAt ? new Date(String(doc.publishedAt)) : new Date()
  const year = Number.isFinite(publishedAt.getFullYear())
    ? publishedAt.getFullYear()
    : new Date().getFullYear()
  const cover = mediaId(doc.cover) ?? photoIds[0]
  const photos = photoIds.map((image) => ({ image }))
  const published = doc.status === 'published'
  const title = String(doc.title || 'Album')

  if (albumId != null) {
    await req.payload.update({
      collection: 'albums',
      id: albumId,
      data: {
        title,
        year,
        published,
        excerpt: typeof doc.excerpt === 'string' ? doc.excerpt : '',
        cover,
        photos,
        relatedPost: postId,
      },
      overrideAccess: true,
      context: { skipAlbumSync: true },
      req,
    })
  } else {
    const slugBase = formatSlug(`galeria-${String(doc.slug || doc.title || postId)}`)
    const created = await req.payload.create({
      collection: 'albums',
      data: {
        title,
        slug: slugBase,
        year,
        published,
        excerpt: typeof doc.excerpt === 'string' ? doc.excerpt : '',
        cover,
        photos,
        relatedPost: postId,
      },
      overrideAccess: true,
      context: { skipAlbumSync: true },
      req,
    })
    albumId = created.id
  }

  const currentRelated = mediaId(doc.relatedAlbum)
  if (currentRelated !== albumId && albumId != null) {
    await req.payload.update({
      collection: 'posts',
      id: postId,
      data: { relatedAlbum: albumId },
      overrideAccess: true,
      context: { skipAlbumSync: true },
      req,
    })
  }

  return doc
}

export async function unpublishAlbumForDeletedPost(
  req: PayloadRequest,
  postId: number | string,
) {
  const found = await req.payload.find({
    collection: 'albums',
    where: { relatedPost: { equals: postId } },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })
  for (const album of found.docs) {
    await req.payload.update({
      collection: 'albums',
      id: album.id,
      data: { published: false, relatedPost: null },
      overrideAccess: true,
      context: { skipAlbumSync: true },
      req,
    })
  }
}
