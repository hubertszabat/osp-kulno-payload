'use client'

import { Button, toast, useAuth } from '@payloadcms/ui'
import React, { useCallback, useState } from 'react'

/**
 * One-click purge of ospkulno.pl edge/HTML cache (Workers Caching).
 * Shown under Ustawienia witryny → Cache i narzędzia.
 */
export const PurgeCacheButton: React.FC = () => {
  const { token } = useAuth()
  const [busy, setBusy] = useState(false)
  const [lastOk, setLastOk] = useState<string | null>(null)

  const onPurge = useCallback(async () => {
    if (!token) {
      toast.error('Brak sesji — zaloguj się ponownie.')
      return
    }
    setBusy(true)
    setLastOk(null)
    try {
      const res = await fetch('/api/purge-front-cache', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `JWT ${token}` } : {}),
        },
        body: JSON.stringify({ purgeEverything: true }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        purged?: unknown
        message?: string
      }
      if (!res.ok || !data.ok) {
        toast.error(data.error || data.message || `Błąd purge (${res.status})`)
        return
      }
      const when = new Date().toLocaleString('pl-PL')
      setLastOk(when)
      toast.success('Cache ospkulno.pl wyczyszczony. Odśwież stronę na telefonie.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Nie udało się wyczyścić cache')
    } finally {
      setBusy(false)
    }
  }, [token])

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        maxWidth: 480,
        padding: '0.25rem 0 1rem',
      }}
    >
      <p style={{ margin: 0, color: 'var(--theme-elevation-800)', lineHeight: 1.45 }}>
        Gdy na telefonie widać starą treść / zdjęcia albo strona „ożywa” dopiero po odświeżeniu —
        wyczyść cache frontu jednym kliknięciem.
      </p>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Button buttonStyle="primary" disabled={busy} onClick={() => void onPurge()}>
          {busy ? 'Czyszczenie…' : 'Wyczyść cache ospkulno.pl'}
        </Button>
        {lastOk ? (
          <span style={{ fontSize: 13, color: 'var(--theme-elevation-600)' }}>
            Ostatnio: {lastOk}
          </span>
        ) : null}
      </div>
    </div>
  )
}
