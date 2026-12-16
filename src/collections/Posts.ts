import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import type { CollectionAfterDeleteHook, CollectionConfig } from 'payload'

import { formatSlug } from '@/lib/formatSlug'
import {
  syncPostGalleryAlbum,
  unpublishAlbumForDeletedPost,
} from '@/hooks/syncPostGalleryAlbum'
import { publicReadContentWrite } from '@/access/roles'
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/revalidate'
import { getPostURL } from '@/lib/site'

const afterDeleteUnpublishAlbum: CollectionAfterDeleteHook = async ({ doc, req }) => {
  if (doc?.id != null) {
    await unpublishAlbumForDeletedPost(req, doc.id)
  }
  return doc
}

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: {
    singular: '📰 Aktualność',
    plural: '📰 Aktualności',
  },
  defaultSort: '-lp',
  admin: {
    group: '📝 Treść',
    useAsTitle: 'title',
    defaultColumns: ['lp', 'title', 'slug', 'status', 'showInGallery', 'publishedAt', 'updatedAt'],
    preview: (doc, { req }) => getPostURL(doc.slug, req),
    livePreview: {
      url: ({ data, req }) => getPostURL(data?.slug, req),
    },
  },
  access: publicReadContentWrite,
  hooks: {
    afterChange: [syncPostGalleryAlbum, revalidateAfterChange],
    afterDelete: [afterDeleteUnpublishAlbum, revalidateAfterDelete],
    beforeChange: [
      async ({ data, operation, req }) => {
        if (!data || operation !== 'create') return data
        if (typeof data.lp === 'number' && data.lp > 0) return data

        const existing = await req.payload.find({
          collection: 'posts',
          limit: 1,
          sort: '-lp',
          depth: 0,
          overrideAccess: true,
        })
        const top = existing.docs[0] as { lp?: number | null } | undefined
        const maxLp = typeof top?.lp === 'number' ? top.lp : 0
        data.lp = maxLp + 1
        return data
      },
    ],
    beforeValidate: [
      ({ data, operation, originalDoc }) => {
        if (!data) return data
        if (operation === 'update' && originalDoc?.slug) {
          data.slug = originalDoc.slug
          return data
        }
        if (data.slug) {
          data.slug = formatSlug(String(data.slug))
        } else if (data.title) {
          data.slug = formatSlug(String(data.title))
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'lp',
      type: 'number',
      label: 'LP',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Numer kolejny — im nowszy wpis, tym wyższy LP. Nadawany automatycznie.',
      },
    },
    {
      name: 'title',
      type: 'text',
      label: 'Tytuł',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Adres URL',
      required: false,
      unique: true,
      index: true,
      access: {
        update: () => false,
      },
      admin: {
        position: 'sidebar',
        description:
          'Generowany automatycznie z tytułu. Po zapisaniu nie można go zmienić.',
        components: {
          Field: '/components/AutoSlugField#AutoSlugField',
        },
      },
    },
    {
      name: 'status',
      type: 'select',
      label: 'Status',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Szkic', value: 'draft' },
        { label: 'Opublikowany', value: 'published' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: 'Data publikacji',
      admin: {
        position: 'sidebar',
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      name: 'showInGallery',
      type: 'checkbox',
      label: 'Pokaż w Galerii',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description:
          'Włącz dla ważniejszych uroczystości / wydarzeń. Po zapisie utworzy (lub zaktualizuje) album na /galeria ze zdjęć z galerii poniżej i powiąże go z tą aktualnością.',
      },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      label: 'Lead / zajawka',
    },
    {
      name: 'cover',
      type: 'upload',
      label: 'Okładka',
      relationTo: 'media',
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Treść',
      admin: {
        disableListColumn: true,
      },
    },
    {
      name: 'gallery',
      type: 'array',
      label: 'Galeria zdjęć',
      labels: {
        singular: 'Zdjęcie',
        plural: 'Zdjęcia',
      },
      admin: {
        description:
          'Zdjęcia przy relacji. Jeśli włączysz „Pokaż w Galerii”, te same zdjęcia trafią na /galeria jako album.',
      },
      fields: [
        {
          name: 'image',
          type: 'upload',
          label: 'Zdjęcie',
          relationTo: 'media',
          required: true,
        },
      ],
    },
    {
      name: 'relatedAlbum',
      type: 'relationship',
      label: 'Album w Galerii',
      relationTo: 'albums',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Ustawiane automatycznie po włączeniu „Pokaż w Galerii”. Link „Zobacz album” na stronie aktualności.',
      },
    },
    {
      name: 'author',
      type: 'relationship',
      label: 'Autor',
      relationTo: 'users',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'seo',
      type: 'group',
      label: 'SEO',
      fields: [
        OverviewField({
          titlePath: 'seo.title',
          descriptionPath: 'seo.description',
          imagePath: 'seo.image',
        }),
        MetaTitleField({
          hasGenerateFn: true,
          overrides: {
            required: false,
            localized: false,
            label: 'Tytuł SEO',
          },
        }),
        MetaDescriptionField({
          hasGenerateFn: true,
          overrides: {
            required: false,
            localized: false,
            label: 'Opis SEO',
          },
        }),
        {
          name: 'keywords',
          type: 'text',
          label: 'Słowa kluczowe',
          admin: {
            description: 'Opcjonalnie — frazy lokalne (np. OSP Kulno, Kuryłówka).',
          },
        },
        MetaImageField({
          relationTo: 'media',
          overrides: {
            localized: false,
            label: 'Grafika SEO / Open Graph',
          },
        }),
        PreviewField({
          hasGenerateFn: true,
          titlePath: 'seo.title',
          descriptionPath: 'seo.description',
        }),
      ],
    },
  ],
}
