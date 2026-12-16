/**
 * Copy existing R2 media from bucket root into ospkulno.pl/{folder}/…
 * and assign Payload folders + prefix so CMS URLs resolve again.
 *
 * Usage:
 *   PAYLOAD_URL=https://cms.ospkulno.pl pnpm exec tsx scripts/migrate-media-to-folders.ts
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CMS_ROOT = path.resolve(__dirname, '..')
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'
const BUCKET = process.env.R2_BUCKET || 'osp-kulno-payload-r2'
const DOMAIN = 'ospkulno.pl'

type MediaDoc = {
  id: number
  filename?: string | null
  alt?: string | null
  prefix?: string | null
  folder?: number | { id: number } | null
}

async function login(): Promise<string> {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const data = (await res.json()) as { token?: string }
  if (!res.ok || !data.token) throw new Error(`login failed: ${JSON.stringify(data)}`)
  return data.token
}

async function listMedia(token: string): Promise<MediaDoc[]> {
  const docs: MediaDoc[] = []
  let page = 1
  for (;;) {
    const res = await fetch(`${BASE}/api/media?limit=100&page=${page}&depth=0`, {
      headers: { Authorization: `JWT ${token}` },
    })
    const data = (await res.json()) as { docs: MediaDoc[]; hasNextPage?: boolean }
    docs.push(...(data.docs || []))
    if (!data.hasNextPage) break
    page += 1
  }
  return docs
}

async function folderMap(token: string): Promise<Record<string, number>> {
  const res = await fetch(`${BASE}/api/payload-folders?limit=100&depth=0`, {
    headers: { Authorization: `JWT ${token}` },
  })
  const data = (await res.json()) as {
    docs: { id: number; name: string; folder?: number | { id: number } | null }[]
  }
  const byName: Record<string, number> = {}
  for (const f of data.docs || []) {
    byName[f.name] = f.id
  }
  return byName
}

/** Subfolder under domain (empty = domain root). */
function classify(doc: MediaDoc): string {
  const name = (doc.filename || '').toLowerCase()
  const alt = (doc.alt || '').toLowerCase()
  if (name.includes('logo') || alt.includes('logo')) return 'logo'
  if (name.startsWith('hero') || alt.includes('hero')) return 'hero'
  if (name.includes('remiza') || alt.includes('kontakt') || alt.includes('remiza')) return 'kontakt'
  if (
    name.includes('history') ||
    name.includes('community') ||
    name.includes('firefighter') ||
    alt.includes('historia') ||
    alt.includes('o nas')
  ) {
    return 'strony'
  }
  // seeded post uploads / misc photos
  if (/^\d+-/.test(name) || name.includes('jpg') || name.includes('png')) {
    if (name.includes('logo') || name.includes('hero') || name.includes('remiza')) {
      // already handled
    } else if (/^\d{10,}/.test(name)) return 'aktualnosci'
  }
  if (/^\d{10,}/.test(name)) return 'aktualnosci'
  return ''
}

function r2Copy(srcKey: string, destKey: string) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'osp-r2-'))
  const local = path.join(tmp, path.basename(srcKey).replace(/[^\w.-]+/g, '_'))
  try {
    execFileSync(
      'pnpm',
      ['exec', 'wrangler', 'r2', 'object', 'get', `${BUCKET}/${srcKey}`, '--file', local, '--remote'],
      { cwd: CMS_ROOT, stdio: 'pipe' },
    )
    execFileSync(
      'pnpm',
      [
        'exec',
        'wrangler',
        'r2',
        'object',
        'put',
        `${BUCKET}/${destKey}`,
        '--file',
        local,
        '--remote',
      ],
      { cwd: CMS_ROOT, stdio: 'pipe' },
    )
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

async function r2Exists(key: string): Promise<boolean> {
  const tmp = path.join(os.tmpdir(), `osp-r2-probe-${Date.now()}`)
  try {
    execFileSync(
      'pnpm',
      ['exec', 'wrangler', 'r2', 'object', 'get', `${BUCKET}/${key}`, '--file', tmp, '--remote'],
      { cwd: CMS_ROOT, stdio: 'pipe' },
    )
    fs.rmSync(tmp, { force: true })
    return true
  } catch {
    fs.rmSync(tmp, { force: true })
    return false
  }
}

async function patchMedia(
  token: string,
  id: number,
  body: { folder: number; prefix: string },
) {
  const res = await fetch(`${BASE}/api/media/${id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `JWT ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`patch media ${id}: ${JSON.stringify(data)}`)
}

async function main() {
  console.log('BASE', BASE, 'BUCKET', BUCKET)
  const token = await login()
  const folders = await folderMap(token)
  const domainId = folders[DOMAIN]
  if (!domainId) throw new Error(`missing domain folder ${DOMAIN}`)

  const media = await listMedia(token)
  console.log('media count', media.length)

  for (const doc of media) {
    const filename = doc.filename
    if (!filename) {
      console.warn('skip no filename', doc.id)
      continue
    }

    const sub = classify(doc)
    const folderId = sub ? folders[sub] : domainId
    if (!folderId) throw new Error(`missing folder for sub=${sub}`)

    const destKey = sub ? `${DOMAIN}/${sub}/${filename}` : `${DOMAIN}/${filename}`
    const prefix = sub // composite: collection ospkulno.pl + doc prefix

    // Prefer source at root; fall back if already under domain
    let sourceKey = filename
    if (!(await r2Exists(sourceKey))) {
      if (await r2Exists(`${DOMAIN}/${filename}`)) sourceKey = `${DOMAIN}/${filename}`
      else if (await r2Exists(destKey)) sourceKey = destKey
      else {
        console.warn('MISSING in R2', doc.id, filename)
        continue
      }
    }

    if (sourceKey !== destKey) {
      console.log('copy', sourceKey, '→', destKey)
      r2Copy(sourceKey, destKey)
    } else {
      console.log('already at', destKey)
    }

    console.log('patch', doc.id, { folder: folderId, prefix })
    await patchMedia(token, doc.id, { folder: folderId, prefix })
  }

  console.log('done')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
