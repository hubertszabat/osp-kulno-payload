'use client'

import { useDocumentInfo, useFormProcessing } from '@payloadcms/ui'
import React, { useEffect, useRef } from 'react'

import { getPageURL } from '@/lib/site'

export const RedirectAfterCreate: React.FC = () => {
  const { data, id } = useDocumentInfo()
  const processing = useFormProcessing()
  const slug = typeof data?.slug === 'string' ? data.slug : undefined
  const startedOnCreate = useRef(false)
  const savingCreate = useRef(false)

  useEffect(() => {
    startedOnCreate.current = window.location.pathname.includes('/create')
  }, [])

  useEffect(() => {
    if (startedOnCreate.current && processing) {
      savingCreate.current = true
    }

    if (!processing && savingCreate.current && id && slug) {
      savingCreate.current = false
      const url = getPageURL(slug)
      if (url) window.location.assign(url)
    }
  }, [id, processing, slug])

  return null
}
