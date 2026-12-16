import type { GlobalConfig } from 'payload'

import { hideFromContentModerators, publicReadSiteAdminUpdate } from '@/access/roles'

/** Domain-wide SEO defaults (fallback when page/post has no own SEO). */
export const Seo: GlobalConfig = {
  slug: 'seo',
  label: '🔍 SEO (cała domena)',
  admin: {
    description:
      'Domyślne meta dla ospkulno.pl — gdy podstrona nie ma własnego SEO. Tytuł / opis / grafika OG.',
    group: '⚙️ Ustawienia witryny',
    hidden: hideFromContentModerators,
  },
  access: publicReadSiteAdminUpdate,
  hooks: {
    afterChange: [
      ({ doc }) => {
        void import('@/lib/revalidate').then(({ revalidateGlobals }) => revalidateGlobals('seo'))
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'titleTemplate',
      type: 'text',
      label: 'Szablon tytułu',
      defaultValue: '%s — OSP Kulno',
      admin: {
        description: 'Użyj %s jako miejsce na tytuł podstrony.',
      },
    },
    {
      name: 'defaultTitle',
      type: 'text',
      label: 'Domyślny tytuł (strona główna / fallback)',
      required: true,
      defaultValue: 'OSP Kulno — Ochotnicza Straż Pożarna w Kulnie',
    },
    {
      name: 'defaultDescription',
      type: 'textarea',
      label: 'Domyślny opis SEO',
      required: true,
      defaultValue:
        'Oficjalna strona Ochotniczej Straży Pożarnej w Kulnie (gmina Kuryłówka). Aktualności, historia jednostki, galeria, kontakt — 24/7 w służbie mieszkańcom.',
    },
    {
      name: 'defaultOgImage',
      type: 'upload',
      label: 'Domyślna grafika Open Graph',
      relationTo: 'media',
      admin: {
        description: 'Używana gdy strona/aktualność nie ma własnej grafiki SEO.',
      },
    },
    {
      name: 'keywords',
      type: 'text',
      label: 'Domyślne słowa kluczowe',
      defaultValue:
        'OSP Kulno, Ochotnicza Straż Pożarna Kulno, straż pożarna Kuryłówka, druhowie OSP, ratownictwo Podkarpacie',
    },
    {
      name: 'twitterCard',
      type: 'select',
      label: 'Twitter card',
      defaultValue: 'summary_large_image',
      options: [
        { label: 'Summary large image', value: 'summary_large_image' },
        { label: 'Summary', value: 'summary' },
      ],
    },
  ],
}
