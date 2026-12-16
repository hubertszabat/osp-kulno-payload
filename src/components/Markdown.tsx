import React from 'react'

import { renderMarkdown } from '@/lib/markdown'

export const Markdown = ({ source }: { source?: string | null }) => {
  if (!source) return null
  return <div className="page-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(source) }} />
}
