import { unstable_cache } from 'next/cache'

import { getPageBySlug, getPostBySlug, getPublishedPosts } from '@/lib/content'
import { CACHE_TAGS } from '@/lib/revalidate'
import { getHeaderMenu } from '@/lib/menu'

export const getCachedPublishedPosts = (limit = 50) =>
  unstable_cache(() => getPublishedPosts(limit), [`posts-list-${limit}`], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.posts],
    revalidate: false,
  })()

export const getCachedPostBySlug = (slug: string) =>
  unstable_cache(() => getPostBySlug(slug), [`post-${slug}`], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.posts],
    revalidate: false,
  })()

export const getCachedPageBySlug = (slug: string) =>
  unstable_cache(() => getPageBySlug(slug), [`page-${slug}`], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.pages],
    revalidate: false,
  })()

export const getCachedHeaderMenu = () =>
  unstable_cache(() => getHeaderMenu(), ['header-menu'], {
    tags: [CACHE_TAGS.site, CACHE_TAGS.menu],
    revalidate: false,
  })()
