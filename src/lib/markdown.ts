const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const safeUrl = (value: string) => {
  const url = value.trim()
  if (url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://')) return url
  return '#'
}

const formatInline = (value: string) => {
  let html = escapeHtml(value)
  html = html.replace(/!\[([^\]]*)]\(([^)]+)\)/g, (_match, alt, url) => {
    return `<img alt="${escapeHtml(alt)}" src="${escapeHtml(safeUrl(url))}" />`
  })
  html = html.replace(/\[([^\]]+)]\(([^)]+)\)/g, (_match, label, url) => {
    return `<a href="${escapeHtml(safeUrl(url))}">${label}</a>`
  })
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
  return html
}

export const renderMarkdown = (source?: string | null) => {
  if (!source?.trim()) return ''

  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const html: string[] = []
  let inList = false

  const closeList = () => {
    if (inList) {
      html.push('</ul>')
      inList = false
    }
  }

  for (const line of lines) {
    const heading = line.match(/^(#{1,3})\s+(.*)$/)
    if (heading) {
      closeList()
      const level = heading[1].length
      html.push(`<h${level}>${formatInline(heading[2])}</h${level}>`)
      continue
    }

    const listItem = line.match(/^[-*]\s+(.*)$/)
    if (listItem) {
      if (!inList) {
        html.push('<ul>')
        inList = true
      }
      html.push(`<li>${formatInline(listItem[1])}</li>`)
      continue
    }

    if (!line.trim()) {
      closeList()
      continue
    }

    closeList()
    html.push(`<p>${formatInline(line)}</p>`)
  }

  closeList()
  return html.join('')
}
