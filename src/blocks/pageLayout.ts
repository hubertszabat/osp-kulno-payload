import type { Block } from 'payload'

import {
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

const sectionRichText = lexicalEditor({
  features: ({ rootFeatures }) => [
    ...rootFeatures,
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    FixedToolbarFeature(),
    InlineToolbarFeature(),
  ],
})

const blockAdmin = {
  disableBlockName: true,
  components: {
    Label: '/components/LayoutBlockLabel#LayoutBlockLabel',
  },
} as const

export const HeroBlock: Block = {
  slug: 'hero',
  labels: { singular: 'Hero — baner na górze', plural: 'Hero' },
  admin: blockAdmin,
  fields: [
    { name: 'eyebrow', type: 'text', label: 'Nadtytuł' },
    { name: 'heading', type: 'textarea', label: 'Nagłówek', required: true },
    { name: 'text', type: 'textarea', label: 'Tekst pod nagłówkiem' },
    {
      name: 'image',
      type: 'upload',
      label: 'Zdjęcie tła',
      relationTo: 'media',
    },
    {
      name: 'buttons',
      type: 'array',
      label: 'Przyciski',
      labels: { singular: 'Przycisk', plural: 'Przyciski' },
      fields: [
        { name: 'label', type: 'text', label: 'Etykieta', required: true },
        { name: 'href', type: 'text', label: 'Adres (np. /o-nas)', required: true },
        {
          name: 'style',
          type: 'select',
          label: 'Styl',
          defaultValue: 'primary',
          options: [
            { label: 'Główny', value: 'primary' },
            { label: 'Drugorzędny', value: 'secondary' },
            { label: 'Tekstowy', value: 'ghost' },
          ],
        },
      ],
    },
  ],
}

export const StatsBlock: Block = {
  slug: 'stats',
  labels: { singular: 'Statystyki — pasek liczb', plural: 'Statystyki' },
  admin: blockAdmin,
  fields: [
    {
      name: 'items',
      type: 'array',
      label: 'Pozycje',
      minRows: 1,
      maxRows: 8,
      fields: [
        { name: 'value', type: 'text', label: 'Wartość (np. 75+)', required: true },
        { name: 'label', type: 'text', label: 'Podpis', required: true },
        {
          name: 'accent',
          type: 'checkbox',
          label: 'Wyróżnij kolorem',
          defaultValue: false,
        },
      ],
    },
  ],
}

export const RichSectionBlock: Block = {
  slug: 'richSection',
  labels: { singular: 'Sekcja tekstowa', plural: 'Sekcje tekstowe' },
  admin: blockAdmin,
  fields: [
    { name: 'heading', type: 'text', label: 'Nagłówek sekcji' },
    {
      name: 'body',
      type: 'richText',
      label: 'Treść',
      editor: sectionRichText,
    },
  ],
}

export const CardsBlock: Block = {
  slug: 'cards',
  labels: { singular: 'Siatka kart', plural: 'Siatki kart' },
  admin: blockAdmin,
  fields: [
    { name: 'heading', type: 'text', label: 'Nagłówek' },
    { name: 'intro', type: 'textarea', label: 'Wstęp' },
    {
      name: 'items',
      type: 'array',
      label: 'Karty',
      minRows: 1,
      fields: [
        {
          name: 'icon',
          type: 'select',
          label: 'Ikona',
          defaultValue: 'flame',
          options: [
            { label: 'Płomień', value: 'flame' },
            { label: 'Tarcza', value: 'shield' },
            { label: 'Wóz', value: 'truck' },
            { label: 'Handshake', value: 'heart' },
            { label: 'Kalendarz', value: 'calendar' },
            { label: 'Nagroda', value: 'award' },
            { label: 'Ludzie', value: 'users' },
            { label: 'Zegar', value: 'clock' },
            { label: 'Pin', value: 'map' },
            { label: 'Telefon', value: 'phone' },
            { label: 'E-mail', value: 'mail' },
          ],
        },
        { name: 'title', type: 'text', label: 'Tytuł', required: true },
        { name: 'text', type: 'textarea', label: 'Opis', required: true },
      ],
    },
  ],
}

export const SplitBlock: Block = {
  slug: 'split',
  labels: { singular: 'Tekst + zdjęcie', plural: 'Tekst + zdjęcie' },
  admin: blockAdmin,
  fields: [
    { name: 'eyebrow', type: 'text', label: 'Nadtytuł' },
    { name: 'heading', type: 'text', label: 'Nagłówek', required: true },
    {
      name: 'body',
      type: 'richText',
      label: 'Treść',
      editor: sectionRichText,
    },
    {
      name: 'bullets',
      type: 'array',
      label: 'Punkty (opcjonalnie)',
      fields: [
        {
          name: 'icon',
          type: 'select',
          label: 'Ikona',
          defaultValue: 'clock',
          options: [
            { label: 'Zegar', value: 'clock' },
            { label: 'Ludzie', value: 'users' },
            { label: 'Pin', value: 'map' },
            { label: 'Płomień', value: 'flame' },
            { label: 'Tarcza', value: 'shield' },
            { label: 'Telefon', value: 'phone' },
            { label: 'E-mail', value: 'mail' },
          ],
        },
        { name: 'text', type: 'text', label: 'Tekst', required: true },
      ],
    },
    {
      name: 'image',
      type: 'upload',
      label: 'Zdjęcie',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'imagePosition',
      type: 'select',
      label: 'Pozycja zdjęcia',
      defaultValue: 'left',
      options: [
        { label: 'Lewo', value: 'left' },
        { label: 'Prawo', value: 'right' },
      ],
    },
    {
      name: 'mutedBackground',
      type: 'checkbox',
      label: 'Szare tło sekcji',
      defaultValue: false,
    },
  ],
}

export const PostsBlock: Block = {
  slug: 'posts',
  labels: { singular: 'Aktualności — lista wpisów', plural: 'Aktualności' },
  admin: blockAdmin,
  fields: [
    { name: 'heading', type: 'text', label: 'Nagłówek', defaultValue: 'Aktualności OSP Kulno' },
    { name: 'intro', type: 'textarea', label: 'Wstęp' },
    {
      name: 'limit',
      type: 'number',
      label: 'Ile wpisów pokazać',
      defaultValue: 3,
      min: 1,
      max: 12,
    },
  ],
}

export const FaqBlock: Block = {
  slug: 'faq',
  labels: { singular: 'FAQ — pytania i odpowiedzi', plural: 'FAQ' },
  admin: blockAdmin,
  fields: [
    {
      name: 'heading',
      type: 'text',
      label: 'Nagłówek',
      defaultValue: 'Najczęściej zadawane pytania',
    },
    {
      name: 'items',
      type: 'array',
      label: 'Pytania',
      minRows: 1,
      fields: [
        { name: 'question', type: 'text', label: 'Pytanie', required: true },
        { name: 'answer', type: 'textarea', label: 'Odpowiedź', required: true },
      ],
    },
  ],
}

export const CtaBlock: Block = {
  slug: 'cta',
  labels: { singular: 'CTA — wezwanie do działania', plural: 'CTA' },
  admin: blockAdmin,
  fields: [
    { name: 'heading', type: 'text', label: 'Nagłówek', required: true },
    { name: 'text', type: 'textarea', label: 'Tekst' },
    {
      name: 'buttons',
      type: 'array',
      label: 'Przyciski / telefony',
      fields: [
        { name: 'label', type: 'text', label: 'Etykieta', required: true },
        { name: 'href', type: 'text', label: 'Adres (np. tel:998)', required: true },
        {
          name: 'style',
          type: 'select',
          label: 'Styl',
          defaultValue: 'primary',
          options: [
            { label: 'Główny', value: 'primary' },
            { label: 'Obramowanie', value: 'outline' },
          ],
        },
      ],
    },
    {
      name: 'image',
      type: 'upload',
      label: 'Zdjęcie (opcjonalnie)',
      relationTo: 'media',
    },
  ],
}

export const MediaBlock: Block = {
  slug: 'mediaBlock',
  labels: { singular: 'Zdjęcie / media', plural: 'Media' },
  admin: blockAdmin,
  fields: [
    {
      name: 'image',
      type: 'upload',
      label: 'Plik',
      relationTo: 'media',
      required: true,
    },
    { name: 'caption', type: 'text', label: 'Podpis' },
  ],
}

export const pageLayoutBlocks: Block[] = [
  HeroBlock,
  StatsBlock,
  PostsBlock,
  CardsBlock,
  SplitBlock,
  RichSectionBlock,
  MediaBlock,
  FaqBlock,
  CtaBlock,
]
