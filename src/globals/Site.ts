import type { GlobalConfig } from 'payload'

import { hideFromContentModerators, publicReadSiteAdminUpdate } from '@/access/roles'

/** Site chrome: brand, header label, footer contact — mirrors ospkulno.pl SiteLayout. */
export const Site: GlobalConfig = {
  slug: 'site',
  label: '🏠 Witryna (nagłówek / stopka)',
  admin: {
    description: 'Nazwa, logo oraz dane w nagłówku i stopce na ospkulno.pl. Linki menu → kolekcja Menu.',
    group: '⚙️ Ustawienia witryny',
    hidden: hideFromContentModerators,
  },
  access: publicReadSiteAdminUpdate,
  hooks: {
    afterChange: [
      ({ doc }) => {
        // Dynamic import — avoid loading next/cache during admin SSR of this global
        void import('@/lib/revalidate').then(({ revalidateGlobals }) => revalidateGlobals('site'))
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'siteName',
      type: 'text',
      label: 'Nazwa (krótka)',
      required: true,
      defaultValue: 'OSP Kulno',
    },
    {
      name: 'siteNameFull',
      type: 'text',
      label: 'Nazwa pełna',
      defaultValue: 'Ochotnicza Straż Pożarna w Kulnie',
    },
    {
      name: 'tagline',
      type: 'text',
      label: 'Motto / slogan',
      defaultValue: 'Bogu na chwałę, ludziom na pożytek',
    },
    {
      name: 'logo',
      type: 'upload',
      label: 'Logo',
      relationTo: 'media',
      admin: {
        description: 'Logo w nagłówku i stopce (najlepiej kwadrat PNG/SVG, max ~256×256).',
      },
    },
    {
      name: 'footerAbout',
      type: 'textarea',
      label: 'Krótki opis pod logo',
      defaultValue:
        'Ochotnicza Straż Pożarna w Kulnie — w służbie mieszkańców gminy Kuryłówka od pokoleń.',
    },
    {
      name: 'footerNavTitle',
      type: 'text',
      label: 'Nagłówek kolumny nawigacji',
      defaultValue: 'Nawigacja',
    },
    {
      name: 'footerContactTitle',
      type: 'text',
      label: 'Nagłówek kolumny kontaktu',
      defaultValue: 'Kontakt',
    },
    {
      name: 'addressLine1',
      type: 'text',
      label: 'Adres — linia 1',
      defaultValue: 'Kulno, gmina Kuryłówka,',
    },
    {
      name: 'addressLine2',
      type: 'text',
      label: 'Adres — linia 2',
      defaultValue: 'woj. podkarpackie',
    },
    {
      name: 'phonePrimary',
      type: 'text',
      label: 'Telefon alarmowy 1',
      defaultValue: '998',
    },
    {
      name: 'phoneSecondary',
      type: 'text',
      label: 'Telefon alarmowy 2',
      defaultValue: '112',
    },
    {
      name: 'email',
      type: 'text',
      label: 'E-mail',
      defaultValue: 'kontakt@ospkulno.pl',
    },
    {
      name: 'copyright',
      type: 'text',
      label: 'Copyright (bez roku — rok dokleja front)',
      defaultValue: 'Ochotnicza Straż Pożarna w Kulnie. Wszelkie prawa zastrzeżone.',
    },
  ],
}
