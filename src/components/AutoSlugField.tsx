'use client'

import type { TextFieldClientComponent } from 'payload'
import { TextField, useDocumentInfo, useField, useFormFields } from '@payloadcms/ui'
import React, { useEffect } from 'react'

import { formatSlug } from '@/lib/formatSlug'

/**
 * On create: fills slug from title as you type.
 * On edit: read-only (slug is locked server-side too).
 */
export const AutoSlugField: TextFieldClientComponent = (props) => {
  const { path } = props
  const { id } = useDocumentInfo()
  const locked = Boolean(id)
  const { value, setValue } = useField<string>({ path })
  const title = useFormFields(([fields]) => fields.title?.value as string | undefined)

  useEffect(() => {
    if (locked) return
    if (typeof title !== 'string') return
    const next = formatSlug(title)
    if (next !== (value || '')) setValue(next)
  }, [title, locked, value, setValue])

  return <TextField {...props} readOnly={locked} />
}
