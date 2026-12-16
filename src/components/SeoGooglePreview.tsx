'use client'

import React, { useEffect, useState } from 'react'
import {
  useAllFormFields,
  useConfig,
  useDocumentInfo,
  useForm,
  useLocale,
} from '@payloadcms/ui'
import { reduceToSerializableFields } from '@payloadcms/ui/shared'
import { formatAdminURL } from 'payload/shared'

type MediaValue =
  | number
  | string
  | {
      id?: number | string
      url?: string | null
      filename?: string | null
      sizes?: Record<string, { url?: string | null } | undefined>
    }
  | null
  | undefined

function mediaPreviewUrl(value: MediaValue, apiRoute: string): string | null {
  if (!value) return null
  if (typeof value === 'object') {
    const sized =
      value.sizes?.og?.url ||
      value.sizes?.thumbnail?.url ||
      value.sizes?.square?.url ||
      value.url
    if (sized) {
      if (sized.startsWith('http') || sized.startsWith('/')) return sized
      return `${apiRoute}${sized.startsWith('/') ? '' : '/'}${sized}`
    }
  }
  return null
}

/**
 * Google-like SEO preview with image (plugin PreviewField does not render images).
 */
export function SeoGooglePreview() {
  const [fields] = useAllFormFields()
  const { getData } = useForm()
  const docInfo = useDocumentInfo()
  const locale = useLocale()
  const {
    config: { routes },
  } = useConfig()
  const api = routes?.api || '/api'

  const title = (fields['seo.title']?.value as string) || ''
  const description = (fields['seo.description']?.value as string) || ''
  const imageField = fields['seo.image']?.value as MediaValue
  const slug = (fields.slug?.value as string) || ''

  const [href, setHref] = useState<string>('https://ospkulno.pl')
  const [fetchedImageUrl, setFetchedImageUrl] = useState<string | null>(null)

  useEffect(() => {
    const fromValue = mediaPreviewUrl(imageField, api)
    if (fromValue) {
      setFetchedImageUrl(fromValue)
      return
    }
    const id =
      typeof imageField === 'number' || typeof imageField === 'string'
        ? imageField
        : imageField && typeof imageField === 'object'
          ? imageField.id
          : null
    if (id == null) {
      setFetchedImageUrl(null)
      return
    }
    let cancelled = false
    void fetch(`${api}/media/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: unknown) => {
        if (cancelled || !json || typeof json !== 'object') return
        const doc =
          'doc' in json && json.doc && typeof json.doc === 'object'
            ? (json.doc as MediaValue)
            : (json as MediaValue)
        setFetchedImageUrl(mediaPreviewUrl(doc, api))
      })
      .catch(() => {
        if (!cancelled) setFetchedImageUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [api, imageField])

  useEffect(() => {
    const endpoint = formatAdminURL({
      apiRoute: api,
      path: '/plugin-seo/generate-url',
    })

    const run = async () => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: docInfo.id,
            collectionSlug: docInfo.collectionSlug,
            doc: getData(),
            docPermissions: docInfo.docPermissions,
            globalSlug: docInfo.globalSlug,
            hasPublishPermission: docInfo.hasPublishPermission,
            hasSavePermission: docInfo.hasSavePermission,
            initialData: docInfo.initialData,
            initialState: reduceToSerializableFields(docInfo.initialState ?? {}),
            locale: typeof locale === 'object' ? locale?.code : locale,
            title,
          }),
        })
        if (!res.ok) return
        const json = (await res.json()) as { result?: string }
        if (json.result) setHref(json.result)
      } catch {
        // keep fallback
      }
    }

    void run()
  }, [api, docInfo, getData, locale, title, slug])

  const imageUrl = fetchedImageUrl

  const displayTitle = title.trim() || 'Tytuł SEO (brak)'
  const displayDescription =
    description.trim() || 'Opis SEO pojawi się tutaj po uzupełnieniu pola powyżej.'

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ marginBottom: 4, fontWeight: 600 }}>Podgląd w Google</div>
      <div style={{ color: 'var(--theme-elevation-500)', marginBottom: 10, fontSize: 13 }}>
        Przybliżony wygląd wyniku wyszukiwania (z grafiką SEO).
      </div>

      <div
        style={{
          background: 'var(--theme-elevation-50)',
          borderRadius: 8,
          boxShadow: '0 0 10px rgba(0,0,0,0.08)',
          maxWidth: 640,
          overflow: 'hidden',
          width: '100%',
        }}
      >
        {imageUrl ? (
          <div
            style={{
              background: 'var(--theme-elevation-100)',
              height: 160,
              overflow: 'hidden',
              width: '100%',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt=""
              style={{ display: 'block', height: '100%', objectFit: 'cover', width: '100%' }}
            />
          </div>
        ) : (
          <div
            style={{
              alignItems: 'center',
              background: 'var(--theme-elevation-100)',
              color: 'var(--theme-elevation-500)',
              display: 'flex',
              fontSize: 13,
              height: 120,
              justifyContent: 'center',
            }}
          >
            Brak grafiki SEO — dodaj zdjęcie powyżej
          </div>
        )}

        <div style={{ padding: 16, pointerEvents: 'none' }}>
          <div style={{ color: '#202124', fontSize: 14, marginBottom: 4 }}>{href}</div>
          <div
            style={{
              color: '#1a0dab',
              fontSize: 20,
              fontWeight: 400,
              lineHeight: 1.3,
              marginBottom: 4,
            }}
          >
            {displayTitle}
          </div>
          <div style={{ color: '#4d5156', fontSize: 14, lineHeight: 1.45 }}>{displayDescription}</div>
        </div>
      </div>
    </div>
  )
}
