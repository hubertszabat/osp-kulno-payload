import type { Metadata } from 'next'

import { CmsPageView, pageMetadata } from '@/components/CmsPageView'
import { getCachedPageBySlug } from '@/lib/cached-content'

export const revalidate = false // until Payload on-demand revalidation

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCachedPageBySlug('historia')
  return pageMetadata(page, {
    title: 'Historia',
    description:
      'Historia Ochotniczej Straży Pożarnej w Kulnie — pokolenia druhów, tradycja i rozwój jednostki w gminie Kuryłówka.',
    path: '/historia',
  })
}

export default async function HistoriaPage() {
  const page = await getCachedPageBySlug('historia')
  return <CmsPageView page={page} fallbackTitle="Historia" slug="historia" />
}
