import type { GlobalConfig } from 'payload'

import { hideFromContentModerators, isSiteAdmin } from '@/access/roles'

/** Ops tools for site admins — cache purge etc. */
export const Tools: GlobalConfig = {
  slug: 'tools',
  label: '🧹 Cache i narzędzia',
  admin: {
    description:
      'Operacje na żywym froncie ospkulno.pl — m.in. czyszczenie cache CDN (pomaga gdy telefon pokazuje starą wersję).',
    group: '⚙️ Ustawienia witryny',
    hidden: hideFromContentModerators,
  },
  access: {
    read: ({ req: { user } }) => isSiteAdmin(user),
    update: ({ req: { user } }) => isSiteAdmin(user),
  },
  fields: [
    {
      name: 'purgeInfo',
      type: 'ui',
      admin: {
        components: {
          Field: '/components/PurgeCacheButton#PurgeCacheButton',
        },
      },
    },
  ],
}
