export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://cms.ospkulno.pl'
export const SITE_NAME = 'OSP Kulno'

/** Public website URL (TanStack front), not the CMS host. */
export const PUBLIC_SITE_URL = 'https://ospkulno.pl'

export const getSiteURL = (req?: { headers?: Headers }) => {
  const host = req?.headers?.get('host')
  if (!host) return PUBLIC_SITE_URL
  // When editing in CMS admin, still preview against the public site.
  if (host.includes('cms.') || host.includes('payload')) return PUBLIC_SITE_URL
  const protocol = host.includes('localhost') ? 'http' : 'https'
  return `${protocol}://${host}`
}

export const getPageURL = (
  slug: unknown,
  req?: { headers?: Headers },
  pageType?: unknown,
) => {
  if (typeof slug !== 'string' || !slug) return null
  const base = getSiteURL(req)
  if (slug === 'home') return base
  if (pageType === 'custom') return `${base}/p/${slug}`
  return `${base}/${slug}`
}

export const getPostURL = (slug: unknown, req?: { headers?: Headers }) => {
  if (typeof slug !== 'string' || !slug) return null
  return `${getSiteURL(req)}/aktualnosci/${slug}`
}

export const getAlbumURL = (slug: unknown, req?: { headers?: Headers }) => {
  if (typeof slug !== 'string' || !slug) return null
  return `${getSiteURL(req)}/galeria/${slug}`
}
