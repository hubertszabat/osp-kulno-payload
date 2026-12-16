import type { Media } from '@/payload-types'

export const getMedia = (value: number | Media | null | undefined): Media | null => {
  if (value && typeof value === 'object') return value
  return null
}

export const getMediaUrl = (value: number | Media | null | undefined): string | null => {
  const media = getMedia(value)
  return media?.url || null
}

export const getGalleryItems = (
  gallery:
    | {
        image?: number | Media | null
        id?: string | null
      }[]
    | null
    | undefined,
): { url: string; alt: string }[] => {
  if (!gallery?.length) return []
  return gallery
    .map((item) => {
      const media = getMedia(item.image)
      const url = media?.url
      if (!url) return null
      return { url, alt: media?.alt || '' }
    })
    .filter((item): item is { url: string; alt: string } => Boolean(item))
}
