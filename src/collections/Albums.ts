import type { CollectionConfig } from 'payload'

import { publicReadContentWrite } from '@/access/roles'
import { formatSlug } from '@/lib/formatSlug'
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/revalidate'
import { getAlbumURL } from '@/lib/site'

export const Albums: CollectionConfig = {
  slug: 'albums',
  labels: {
    singular: '📸 Album',
    plural: '📸 Galeria — albumy',
  },
  admin: {
    group: '📝 Treść',
    useAsTitle: 'title',
    defaultColumns: ['title', 'year', 'slug', 'published', 'updatedAt'],
    description:
      'Albumy zdjęć do przeglądania na /galeria. Opis wydarzenia trzymaj w powiązanej aktualności.',
    preview: (doc, { req }) => getAlbumURL(doc.slug, req),
    livePreview: {
      url: ({ data, req }) => getAlbumURL(data?.slug, req),
    },
  },
  access: publicReadContentWrite,
  hooks: {
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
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
      name: 'title',
      type: 'text',
      label: 'Tytuł albumu',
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
        description: 'Generowany z tytułu. Po zapisaniu nie można go zmienić.',
        components: {
          Field: '/components/AutoSlugField#AutoSlugField',
        },
      },
    },
    {
      name: 'year',
      type: 'number',
      label: 'Rok',
      required: true,
      admin: {
        position: 'sidebar',
        description: 'Rok wydarzenia — do sortowania i podpisów.',
        step: 1,
      },
    },
    {
      name: 'published',
      type: 'checkbox',
      label: 'Opublikowany',
      defaultValue: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      label: 'Krótki opis',
      admin: {
        description: '1–2 zdania pod tytułem albumu. Pełna relacja → w aktualności.',
      },
    },
    {
      name: 'cover',
      type: 'upload',
      label: 'Okładka',
      relationTo: 'media',
      admin: {
        description: 'Miniatura na liście /galeria. Domyślnie pierwsze zdjęcie.',
      },
    },
    {
      name: 'photos',
      type: 'array',
      label: 'Zdjęcia',
      labels: {
        singular: 'Zdjęcie',
        plural: 'Zdjęcia',
      },
      minRows: 1,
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
      name: 'relatedPost',
      type: 'relationship',
      label: 'Powiązana aktualność (opis wydarzenia)',
      relationTo: 'posts',
      admin: {
        position: 'sidebar',
        description:
          'Opcjonalnie — link „Czytaj relację” prowadzi do tego wpisu z pełnym opisem.',
      },
    },
  ],
}
