'use client'

import React from 'react'
import { useRowLabel } from '@payloadcms/ui'

type BlockData = {
  blockType?: string
  heading?: string | null
  eyebrow?: string | null
  text?: string | null
  intro?: string | null
  caption?: string | null
  question?: string | null
}

const DESCRIPTIONS: Record<string, string> = {
  hero: 'Baner na górze',
  stats: 'Pasek statystyk',
  posts: 'Lista aktualności',
  cards: 'Siatka kart',
  split: 'Tekst + zdjęcie',
  richSection: 'Sekcja tekstowa',
  mediaBlock: 'Zdjęcie / media',
  faq: 'FAQ — pytania',
  cta: 'Wezwanie do działania',
}

function clip(value: string, max = 42) {
  const v = value.trim().replace(/\s+/g, ' ')
  if (v.length <= max) return v
  return `${v.slice(0, max)}…`
}

export function LayoutBlockLabel() {
  const { data } = useRowLabel<BlockData>()
  const type = data?.blockType || ''
  const base = DESCRIPTIONS[type] || 'Sekcja'
  const hint = clip(
    String(data?.heading || data?.eyebrow || data?.intro || data?.text || data?.caption || ''),
  )

  return (
    <span style={{ fontWeight: 500 }}>
      {hint ? (
        <>
          {base}
          <span style={{ opacity: 0.65 }}> — {hint}</span>
        </>
      ) : (
        base
      )}
    </span>
  )
}
