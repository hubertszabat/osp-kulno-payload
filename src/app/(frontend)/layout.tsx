import React from 'react'

import { SiteShell } from '@/components/SiteShell'
import { getCachedHeaderMenu } from '@/lib/cached-content'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import './styles.css'

/** Avoid D1/workerd at build time (parallel static collection → SQLITE_BUSY). */
export const dynamic = 'force-dynamic'

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Ochotnicza Straż Pożarna w Kulnie`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    'Oficjalna strona Ochotniczej Straży Pożarnej w Kulnie (gmina Kuryłówka). Ratownictwo, prewencja, edukacja i wydarzenia społeczne.',
  icons: {
    icon: '/favicon.png',
  },
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const navItems = await getCachedHeaderMenu()

  return (
    <html lang="pl">
      <body>
        <SiteShell navItems={navItems}>{children}</SiteShell>
      </body>
    </html>
  )
}
