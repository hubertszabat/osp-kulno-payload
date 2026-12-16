import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
} from '@payloadcms/plugin-seo/fields'
import type { CollectionConfig } from 'payload'

import { pageLayoutBlocks } from '@/blocks/pageLayout'
import { publicReadContentWrite } from '@/access/roles'
import { formatSlug } from '@/lib/formatSlug'
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/revalidate'
import { getPageURL } from '@/lib/site'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: {
    singular: '📄 Strona',
    plural: '📄 Strony',
  },
  admin: {
    group: '📝 Treść',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
    preview: (doc, { req }) => getPageURL(doc.slug, req, doc.pageType),
    livePreview: {
      url: ({ data, req }) => getPageURL(data?.slug, req, data?.pageType),
    },
    components: {
      edit: {
        beforeDocumentControls: ['/components/RedirectAfterCreate#RedirectAfterCreate'],
      },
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
      type: 'tabs',
      tabs: [
        {
          label: 'Treść',
          description: 'Sekcje strony widoczne na ospkulno.pl',
          fields: [
            {
              name: 'title',
              type: 'text',
              label: 'Tytuł strony',
              required: true,
            },
            {
              name: 'description',
              type: 'textarea',
              label: 'Opis / zajawka',
            },
            {
              name: 'image',
              type: 'upload',
              label: 'Grafika okładki',
              relationTo: 'media',
            },
            {
              name: 'layout',
              type: 'blocks',
              label: 'Układ strony (sekcje)',
              labels: {
                singular: 'Sekcja',
                plural: 'Sekcje',
              },
              blocks: pageLayoutBlocks,
              admin: {
                description:
                  'Buduj stronę z gotowych sekcji: hero, tekst, zdjęcia, karty, aktualności, FAQ, CTA. To widzi odwiedzający na ospkulno.pl.',
              },
            },
            {
              name: 'content',
              type: 'richText',
              label: 'Dodatkowa treść (prosty tekst)',
              admin: {
                description: 'Opcjonalnie pod sekcjami — albo zamiast nich na prostych podstronach.',
                disableListColumn: true,
              },
            },
          ],
        },
        {
          label: 'SEO',
          description: 'Tytuł, opis i grafika w wynikach Google',
          fields: [
            {
              name: 'seo',
              type: 'group',
              label: false,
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
                MetaImageField({
                  hasGenerateFn: true,
                  relationTo: 'media',
                  overrides: {
                    required: false,
                    localized: false,
                    label: 'Grafika SEO',
                  },
                }),
                {
                  name: 'googlePreview',
                  type: 'ui',
                  label: 'Podgląd',
                  admin: {
                    components: {
                      Field: '/components/SeoGooglePreview#SeoGooglePreview',
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Adres URL',
      // Wypełniane z tytułu (UI + beforeValidate). Nie required w formularzu.
      required: false,
      unique: true,
      index: true,
      access: {
        update: () => false,
      },
      admin: {
        position: 'sidebar',
        description:
          'Generowany automatycznie z tytułu (np. „O nas” → o-nas). Po zapisaniu nie można go zmienić.',
        components: {
          Field: '/components/AutoSlugField#AutoSlugField',
        },
      },
    },
    {
      name: 'published',
      type: 'checkbox',
      label: 'Opublikowana',
      defaultValue: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'pageType',
      type: 'select',
      label: 'Typ strony',
      defaultValue: 'static',
      options: [
        { label: 'Statyczna', value: 'static' },
        { label: 'Własna', value: 'custom' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Strona główna: slug „home”. Własna → adres /p/slug na froncie.',
      },
    },
  ],
}
