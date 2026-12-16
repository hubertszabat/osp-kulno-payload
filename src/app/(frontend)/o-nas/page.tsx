import type { Metadata } from 'next'

import { CmsPageView, pageMetadata } from '@/components/CmsPageView'
import { getCachedPageBySlug } from '@/lib/cached-content'

export const revalidate = false // until Payload on-demand revalidation

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCachedPageBySlug('o-nas')
  return pageMetadata(page, {
    title: 'O nas',
    description:
      'Poznaj druhów Ochotniczej Straży Pożarnej w Kulnie — nasz zarząd, podział bojowy, sprzęt oraz misję służby mieszkańcom gminy Kuryłówka.',
    path: '/o-nas',
  })
}

export default async function ONasPage() {
  const page = await getCachedPageBySlug('o-nas')
  return <CmsPageView page={page} fallbackTitle="O nas" slug="o-nas" />
}
