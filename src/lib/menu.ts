import type { NavNode } from '@/components/SiteShell'
import { getPayloadClient } from '@/lib/content'

const fallbackHeader: NavNode[] = [
  { label: 'Strona główna', href: '/' },
  { label: 'O nas', href: '/o-nas' },
  { label: 'Historia', href: '/historia' },
  { label: 'Aktualności', href: '/aktualnosci' },
  { label: 'Kontakt', href: '/kontakt' },
]

export async function getHeaderMenu(): Promise<NavNode[]> {
  try {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'menu-items',
      depth: 0,
      limit: 100,
      sort: 'position',
      where: {
        and: [{ location: { equals: 'header' } }, { visible: { equals: true } }],
      },
    })
    if (!docs.length) return fallbackHeader

    const byParent = new Map<number | null, typeof docs>()
    for (const row of docs) {
      const parentId =
        row.parent && typeof row.parent === 'object'
          ? row.parent.id
          : typeof row.parent === 'number'
            ? row.parent
            : null
      const arr = byParent.get(parentId) ?? []
      arr.push(row)
      byParent.set(parentId, arr)
    }

    const make = (parent: number | null): NavNode[] =>
      (byParent.get(parent) ?? []).map((r) => ({
        label: r.label,
        href: r.href,
        children: make(r.id),
      }))

    const tree = make(null)
    return tree.length ? tree : fallbackHeader
  } catch {
    return fallbackHeader
  }
}
