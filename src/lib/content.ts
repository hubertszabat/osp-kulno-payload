import { getPayload } from 'payload'

import config from '@/payload.config'
import type { Page, Post } from '@/payload-types'

export async function getPayloadClient() {
  return getPayload({ config: await config })
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'pages',
    depth: 1,
    limit: 1,
    where: { slug: { equals: slug } },
  })
  return docs[0] || null
}

export async function getPublishedPosts(limit = 50): Promise<Post[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'posts',
    depth: 1,
    limit,
    sort: '-publishedAt',
    where: { status: { equals: 'published' } },
  })
  return docs
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'posts',
    depth: 2,
    limit: 1,
    where: {
      and: [{ slug: { equals: slug } }, { status: { equals: 'published' } }],
    },
  })
  return docs[0] || null
}
