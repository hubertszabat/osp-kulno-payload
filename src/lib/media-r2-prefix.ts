import type {
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  PayloadRequest,
} from 'payload'

import { PUBLIC_SITE_URL } from './site'

/** Top-level R2 key segment — one domain per site (e.g. ospkulno.pl). */
export const MEDIA_R2_DOMAIN_PREFIX = new URL(PUBLIC_SITE_URL).hostname

const FOLDERS_SLUG = 'payload-folders'

export function slugifyFolderSegment(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'folder'
}

function folderIdFromData(folder: unknown): number | string | null {
  if (folder == null || folder === '') return null
  if (typeof folder === 'object' && folder !== null && 'id' in folder) {
    const id = (folder as { id: number | string }).id
    return id ?? null
  }
  if (typeof folder === 'number' || typeof folder === 'string') return folder
  return null
}

async function folderBreadcrumbNames(
  req: PayloadRequest,
  folderID: number | string,
): Promise<string[]> {
  const names: string[] = []
  let current: number | string | null = folderID
  const seen = new Set<string>()

  while (current != null) {
    const key = String(current)
    if (seen.has(key)) break
    seen.add(key)

    const folder = await req.payload.findByID({
      collection: FOLDERS_SLUG as 'payload-folders',
      id: current,
      depth: 0,
      overrideAccess: true,
      req,
      select: {
        name: true,
        folder: true,
      },
    })

    if (!folder?.name) break
    names.unshift(String(folder.name))
    current = folderIdFromData(folder.folder)
  }

  return names
}

/**
 * Document-level prefix (under domain). Skips a leading folder named like the
 * domain so Payload UI `ospkulno.pl/logo` → R2 `ospkulno.pl/logo/...`.
 */
export async function buildMediaDocPrefix(
  req: PayloadRequest,
  folder: unknown,
): Promise<string> {
  const folderID = folderIdFromData(folder)
  if (folderID == null) return ''

  const names = await folderBreadcrumbNames(req, folderID)
  if (!names.length) return ''

  const segments = names.map(slugifyFolderSegment)
  if (segments[0] === MEDIA_R2_DOMAIN_PREFIX) segments.shift()
  return segments.filter(Boolean).join('/')
}

export const syncMediaR2PrefixBeforeChange: CollectionBeforeChangeHook = async ({
  data,
  req,
}) => {
  if (!data) return data
  data.prefix = await buildMediaDocPrefix(req, data.folder)
  return data
}

export const syncMediaR2PrefixBeforeOperation: CollectionBeforeOperationHook = async ({
  args,
  operation,
}) => {
  if (operation !== 'create' && operation !== 'update') return args
  if (!args?.data || !args.req) return args
  const data = args.data as { folder?: unknown; prefix?: string }
  data.prefix = await buildMediaDocPrefix(args.req, data.folder)
  return args
}
