'use client'

import type { TextareaFieldClientComponent } from 'payload'
import { FieldError, FieldLabel, useField } from '@payloadcms/ui'
import React, { useRef } from 'react'

import { renderMarkdown } from '@/lib/markdown'
import './MarkdownField.scss'

export const MarkdownField: TextareaFieldClientComponent = ({ field, path, readOnly }) => {
  const { errorMessage, setValue, showError, value } = useField<string>({ path })
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const text = value || ''

  const wrap = (before: string, after = before, placeholder = 'tekst') => {
    const el = textareaRef.current
    if (!el || readOnly) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = text.slice(start, end) || placeholder
    const next = text.slice(0, start) + before + selected + after + text.slice(end)
    setValue(next)
    requestAnimationFrame(() => {
      el.focus()
      const cursor = start + before.length + selected.length + after.length
      el.setSelectionRange(cursor, cursor)
    })
  }

  const prefixLine = (prefix: string) => {
    const el = textareaRef.current
    if (!el || readOnly) return
    const start = el.selectionStart
    const lineStart = text.lastIndexOf('\n', start - 1) + 1
    const next = text.slice(0, lineStart) + prefix + text.slice(lineStart)
    setValue(next)
    requestAnimationFrame(() => {
      el.focus()
      const cursor = start + prefix.length
      el.setSelectionRange(cursor, cursor)
    })
  }

  return (
    <div className="field-type markdown-field">
      <FieldLabel label={field.label} path={path} required={field.required} />
      <div className="markdown-field__toolbar">
        <button disabled={readOnly} onClick={() => prefixLine('## ')} type="button">
          H2
        </button>
        <button disabled={readOnly} onClick={() => wrap('**')} type="button">
          B
        </button>
        <button disabled={readOnly} onClick={() => wrap('*')} type="button">
          I
        </button>
        <button disabled={readOnly} onClick={() => wrap('[', '](https://)', 'link')} type="button">
          Link
        </button>
        <button disabled={readOnly} onClick={() => prefixLine('- ')} type="button">
          Lista
        </button>
      </div>
      <div className="markdown-field__split">
        <textarea
          className="markdown-field__input"
          disabled={readOnly}
          onChange={(event) => setValue(event.target.value)}
          placeholder="## Nagłówek&#10;Treść strony. **Pogrubienie**, *kursywa*, [link](https://)."
          ref={textareaRef}
          rows={14}
          value={text}
        />
        <div
          className="markdown-field__preview"
          dangerouslySetInnerHTML={{
            __html: renderMarkdown(text) || '<p class="markdown-field__empty">Podgląd treści</p>',
          }}
        />
      </div>
      {showError && errorMessage ? <FieldError message={errorMessage} path={path} /> : null}
    </div>
  )
}
