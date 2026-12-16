import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import { hideFromContentModerators, isSiteAdmin } from '@/access/roles'
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/revalidate'

function pagePath(page: { slug?: string | null; pageType?: string | null }): string {
  const slug = typeof page.slug === 'string' ? page.slug : ''
  if (!slug) return '/'
  if (slug === 'home') return '/'
  if (page.pageType === 'custom') return `/p/${slug}`
  return `/${slug}`
}

const syncHref: CollectionBeforeChangeHook = async ({ data, req, operation }) => {
  if (!data) return data

  // Infer linkType for legacy rows that only have href
  if (!data.linkType && typeof data.href === 'string') {
    const href = data.href
    if (href === '/' || href === '') data.linkType = 'home'
    else if (href === '/aktualnosci' || href === '/aktualnosci/') data.linkType = 'posts'
    else if (href === '/galeria' || href === '/galeria/') data.linkType = 'albums'
    else if (/^https?:\/\//i.test(href) || href.startsWith('mailto:') || href.startsWith('tel:')) {
      data.linkType = 'custom'
      if (!data.customUrl) data.customUrl = href
    } else {
      data.linkType = 'custom'
      if (!data.customUrl) data.customUrl = href
    }
  }

  const linkType = data.linkType || 'custom'

  if (linkType === 'home') {
    data.href = '/'
    data.page = null
    data.customUrl = null
  } else if (linkType === 'posts') {
    data.href = '/aktualnosci'
    data.page = null
    data.customUrl = null
  } else if (linkType === 'albums') {
    data.href = '/galeria'
    data.page = null
    data.customUrl = null
  } else if (linkType === 'page') {
    const pageRef = data.page
    const pageId =
      pageRef == null
        ? null
        : typeof pageRef === 'object' && pageRef !== null && 'id' in pageRef
          ? (pageRef as { id: number | string }).id
          : pageRef

    if (pageId == null) {
      throw new Error('Wybierz stronę z listy albo zmień typ odnośnika.')
    }

    const page = await req.payload.findByID({
      collection: 'pages',
      id: pageId,
      depth: 0,
      overrideAccess: true,
    })
    data.href = pagePath(page)
    data.customUrl = null
  } else {
    // custom
    const url = typeof data.customUrl === 'string' ? data.customUrl.trim() : ''
    if (!url) {
      // Fall back to existing href on update if customUrl empty
      if (operation === 'update' && typeof data.href === 'string' && data.href) {
        data.customUrl = data.href
      } else {
        throw new Error('Podaj adres URL (np. /galeria albo https://…).')
      }
    } else {
      data.href = url
    }
    data.page = null
  }

  return data
}

export const MenuItems: CollectionConfig = {
  slug: 'menu-items',
  labels: {
    singular: '🔗 Pozycja menu',
    plural: '🔗 Menu',
  },
  admin: {
    group: '⚙️ Ustawienia witryny',
    useAsTitle: 'label',
    defaultColumns: ['label', 'linkType', 'href', 'location', 'position', 'visible'],
    hidden: hideFromContentModerators,
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => isSiteAdmin(user),
    update: ({ req: { user } }) => isSiteAdmin(user),
    delete: ({ req: { user } }) => isSiteAdmin(user),
  },
  hooks: {
    beforeChange: [syncHref],
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
  },
  fields: [
    {
      name: 'label',
      type: 'text',
      label: 'Etykieta',
      required: true,
    },
    {
      name: 'linkType',
      type: 'select',
      label: 'Typ odnośnika',
      required: true,
      defaultValue: 'page',
      options: [
        { label: 'Strona z CMS', value: 'page' },
        { label: 'Strona główna', value: 'home' },
        { label: 'Lista aktualności', value: 'posts' },
        { label: 'Galeria (albumy)', value: 'albums' },
        { label: 'Własny adres / zewnętrzny', value: 'custom' },
      ],
      admin: {
        description: 'Wybierz stronę z listy albo własny URL — bez ręcznego wpisywania slugów.',
      },
    },
    {
      name: 'page',
      type: 'relationship',
      label: 'Strona',
      relationTo: 'pages',
      admin: {
        condition: (_, siblingData) => siblingData?.linkType === 'page',
        description: 'Lista stron z CMS. Adres URL ustawi się sam.',
      },
    },
    {
      name: 'customUrl',
      type: 'text',
      label: 'Adres URL',
      admin: {
        condition: (_, siblingData) => siblingData?.linkType === 'custom',
        description: 'Np. https://facebook.com/…, /inna-sciezka, mailto:…, tel:998',
        placeholder: 'https://… albo /sciezka',
      },
    },    {
      name: 'href',
      type: 'text',
      label: 'Wynikowy adres',
      admin: {
        readOnly: true,
        description: 'Ustawiane automatycznie na podstawie wyboru powyżej.',
        position: 'sidebar',
      },
    },
    {
      name: 'location',
      type: 'select',
      label: 'Lokalizacja',
      required: true,
      defaultValue: 'header',
      options: [
        { label: 'Nagłówek', value: 'header' },
        { label: 'Stopka', value: 'footer' },
      ],
    },
    {
      name: 'position',
      type: 'number',
      label: 'Kolejność',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'visible',
      type: 'checkbox',
      label: 'Widoczna',
      defaultValue: true,
    },
    {
      name: 'parent',
      type: 'relationship',
      label: 'Rodzic',
      relationTo: 'menu-items',
      admin: {
        description: 'Opcjonalnie — dla podmenu.',
      },
    },
  ],
}
