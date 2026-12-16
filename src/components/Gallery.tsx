'use client'

import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

type LightboxProps = {
  images: string[]
  alts?: string[]
  index: number | null
  onClose: () => void
  onChange: (index: number) => void
}

function Lightbox({ images, alts, index, onClose, onChange }: LightboxProps) {
  const open = index !== null
  const [touchStart, setTouchStart] = useState<number | null>(null)

  const next = useCallback(() => {
    if (index === null) return
    onChange((index + 1) % images.length)
  }, [index, images.length, onChange])

  const prev = useCallback(() => {
    if (index === null) return
    onChange((index - 1 + images.length) % images.length)
  }, [index, images.length, onChange])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, next, prev, onClose])

  if (!open || index === null) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      onTouchStart={(e) => setTouchStart(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStart === null) return
        const dx = e.changedTouches[0].clientX - touchStart
        if (Math.abs(dx) > 50) {
          if (dx < 0) next()
          else prev()
        }
        setTouchStart(null)
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onClose()
        }}
        className="absolute right-4 top-4 z-20 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
        aria-label="Zamknij"
      >
        <X className="h-6 w-6" />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              prev()
            }}
            className="absolute top-1/2 left-2 z-20 -translate-y-1/2 rounded-full bg-white/20 p-2 text-white transition hover:bg-white/30 sm:left-4 sm:p-3"
            aria-label="Poprzednie"
          >
            <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              next()
            }}
            className="absolute top-1/2 right-2 z-20 -translate-y-1/2 rounded-full bg-white/20 p-2 text-white transition hover:bg-white/30 sm:right-4 sm:p-3"
            aria-label="Następne"
          >
            <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" />
          </button>
        </>
      )}

      <figure
        className="relative flex max-h-[92vh] max-w-[92vw] flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={images[index]}
          alt={alts?.[index] || `Zdjęcie ${index + 1} z ${images.length}`}
          className="max-h-[82vh] max-w-[80vw] rounded-lg object-contain shadow-2xl sm:max-w-[85vw]"
        />
        {(alts?.[index] || images.length > 1) && (
          <figcaption className="mt-3 max-w-[85vw] text-center text-sm text-white/80">
            {alts?.[index] && <span className="block">{alts[index]}</span>}
            {images.length > 1 && (
              <span className="block text-white/60">
                {index + 1} / {images.length}
              </span>
            )}
          </figcaption>
        )}
      </figure>
    </div>
  )
}

type GalleryProps = {
  images: string[]
  alts?: string[]
  className?: string
}

export function Gallery({ images, alts, className }: GalleryProps) {
  const [active, setActive] = useState<number | null>(null)
  if (!images.length) return null
  return (
    <>
      <div
        className={cn(
          'grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8',
          className,
        )}
      >
        {images.map((url, i) => (
          <button
            type="button"
            key={url + i}
            onClick={() => setActive(i)}
            className="group relative block aspect-square overflow-hidden rounded-md border border-border bg-muted focus:ring-2 focus:ring-primary focus:outline-none"
            aria-label={alts?.[i] || `Otwórz zdjęcie ${i + 1}`}
          >
            <img
              src={url}
              alt={alts?.[i] || ''}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
            />
            <span className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
          </button>
        ))}
      </div>
      <Lightbox
        images={images}
        alts={alts}
        index={active}
        onClose={() => setActive(null)}
        onChange={setActive}
      />
    </>
  )
}
