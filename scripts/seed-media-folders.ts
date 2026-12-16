/**
 * Seed Payload folders mirroring R2: ospkulno.pl/{logo,hero,aktualnosci,strony,kontakt}
 * Usage: PAYLOAD_URL=https://cms.ospkulno.pl SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... pnpm exec tsx scripts/seed-media-folders.ts
 */
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'
const DOMAIN = 'ospkulno.pl'
const SUBFOLDERS = ['logo', 'hero', 'aktualnosci', 'strony', 'kontakt', 'galeria'] as const
const FOLDERS_SLUG = 'payload-folders'

async function login(): Promise<string> {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const data = (await res.json()) as { token?: string; errors?: unknown }
  if (!res.ok || !data.token) throw new Error(`login failed: ${JSON.stringify(data)}`)
  return data.token
}

async function findFolder(
  token: string,
  name: string,
  parentId: number | string | null,
): Promise<{ id: number | string } | null> {
  const where = parentId
    ? {
        and: [{ name: { equals: name } }, { folder: { equals: parentId } }],
      }
    : {
        and: [{ name: { equals: name } }, { folder: { exists: false } }],
      }
  const qs = new URLSearchParams({
    limit: '1',
    depth: '0',
    where: JSON.stringify(where),
  })
  const res = await fetch(`${BASE}/api/${FOLDERS_SLUG}?${qs}`, {
    headers: { Authorization: `JWT ${token}` },
  })
  const data = (await res.json()) as { docs?: { id: number | string }[] }
  return data.docs?.[0] ?? null
}

async function ensureFolder(
  token: string,
  name: string,
  parentId: number | string | null,
): Promise<number | string> {
  const existing = await findFolder(token, name, parentId)
  if (existing) {
    console.log('exists', parentId ? `${parentId}/` : '', name, '→', existing.id)
    return existing.id
  }

  const body: Record<string, unknown> = {
    name,
    folderType: ['media'],
  }
  if (parentId != null) body.folder = parentId

  const res = await fetch(`${BASE}/api/${FOLDERS_SLUG}`, {
    method: 'POST',
    headers: {
      Authorization: `JWT ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const data = (await res.json()) as { doc?: { id: number | string }; errors?: unknown }
  if (!res.ok || !data.doc?.id) throw new Error(`create folder ${name}: ${JSON.stringify(data)}`)
  console.log('created', parentId ? `${parentId}/` : '', name, '→', data.doc.id)
  return data.doc.id
}

async function main() {
  console.log('BASE', BASE)
  const token = await login()
  const rootId = await ensureFolder(token, DOMAIN, null)
  for (const name of SUBFOLDERS) {
    await ensureFolder(token, name, rootId)
  }
  console.log('done — R2 keys: %s/{%s}/…', DOMAIN, SUBFOLDERS.join(','))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
