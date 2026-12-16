/**
 * Convert all non-WebP CMS media → WebP (quality preserved, smaller for front).
 * Replaces file in-place (same media id) so posts/pages/albums keep working.
 *
 * Usage:
 *   pnpm exec tsx scripts/convert-media-to-webp.ts
 */
import { execFileSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'

/** Photo quality — high visual fidelity, still much smaller than JPEG/PNG. */
const PHOTO_Q = Number(process.env.WEBP_Q || 85)
/** Max long edge (px). Keeps heroes sharp without huge payloads. */
const MAX_EDGE = Number(process.env.WEBP_MAX_EDGE || 1920)

type MediaDoc = {
  id: number
  alt?: string | null
  filename?: string | null
  mimeType?: string | null
  url?: string | null
  folder?: number | { id: number } | null
  prefix?: string | null
  width?: number | null
  height?: number | null
  filesize?: number | null
}

async function login() {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const data = (await res.json()) as { token?: string }
  if (!res.ok || !data.token) throw new Error(JSON.stringify(data))
  return data.token
}

async function listNonWebp(token: string): Promise<MediaDoc[]> {
  const out: MediaDoc[] = []
  let page = 1
  for (;;) {
    const res = await fetch(`${BASE}/api/media?limit=100&page=${page}&depth=0`, {
      headers: { Authorization: `JWT ${token}`, 'User-Agent': 'Mozilla/5.0' },
    })
    const data = (await res.json()) as { docs?: MediaDoc[]; totalPages?: number }
    if (!res.ok) throw new Error(JSON.stringify(data))
    for (const doc of data.docs || []) {
      if (doc.mimeType && doc.mimeType !== 'image/webp') out.push(doc)
    }
    if (!data.totalPages || page >= data.totalPages) break
    page++
  }
  return out
}

function folderId(folder: MediaDoc['folder']): number | undefined {
  if (folder == null) return undefined
  if (typeof folder === 'number') return folder
  if (typeof folder === 'object' && folder && 'id' in folder) return folder.id
  return undefined
}

function webpName(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '') || 'image'
  return `${base}.webp`
}

function imageSize(filePath: string): { w: number; h: number } {
  const out = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', filePath], {
    encoding: 'utf8',
  })
  const w = Number(/pixelWidth:\s*(\d+)/.exec(out)?.[1] || 0)
  const h = Number(/pixelHeight:\s*(\d+)/.exec(out)?.[1] || 0)
  return { w, h }
}

function convertToWebp(srcPath: string, destPath: string, mime: string) {
  const isPng = mime === 'image/png' || srcPath.toLowerCase().endsWith('.png')
  const isLogo = isPng && /logo/i.test(path.basename(srcPath))
  const { w, h } = imageSize(srcPath)
  const long = Math.max(w, h)
  const args: string[] = ['-quiet']

  if (isLogo) {
    args.push('-lossless', '-alpha_q', '100')
  } else {
    args.push('-q', String(PHOTO_Q), '-m', '6', '-af', '-metadata', 'none')
  }

  // Shrink only when larger than MAX_EDGE — never upscale
  if (long > MAX_EDGE && w > 0 && h > 0) {
    if (w >= h) args.push('-resize', String(MAX_EDGE), '0')
    else args.push('-resize', '0', String(MAX_EDGE))
  }

  args.push(srcPath, '-o', destPath)
  execFileSync('cwebp', args, { stdio: 'inherit' })

  // If lossy WebP ended up larger than source, soften quality until smaller (floor q=72)
  if (!isLogo && fs.existsSync(destPath)) {
    const srcSize = fs.statSync(srcPath).size
    let q = PHOTO_Q
    while (fs.statSync(destPath).size > srcSize && q > 72) {
      q -= 6
      const soft: string[] = ['-quiet', '-q', String(q), '-m', '6', '-af', '-metadata', 'none']
      if (long > MAX_EDGE && w > 0 && h > 0) {
        if (w >= h) soft.push('-resize', String(MAX_EDGE), '0')
        else soft.push('-resize', '0', String(MAX_EDGE))
      }
      soft.push(srcPath, '-o', destPath)
      execFileSync('cwebp', soft, { stdio: 'inherit' })
    }
  }
}

async function download(url: string, dest: string) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!res.ok) throw new Error(`download ${url}: ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(dest, buf)
  return buf.length
}

async function replaceMedia(token: string, doc: MediaDoc, webpPath: string, webpFilename: string) {
  const buf = fs.readFileSync(webpPath)
  const form = new FormData()
  form.append('file', new Blob([buf], { type: 'image/webp' }), webpFilename)
  const payload: Record<string, unknown> = {
    alt: doc.alt || webpFilename.replace(/\.webp$/, ''),
  }
  const fid = folderId(doc.folder)
  if (fid != null) payload.folder = fid

  form.append('_payload', JSON.stringify(payload))

  const res = await fetch(`${BASE}/api/media/${doc.id}`, {
    method: 'PATCH',
    headers: { Authorization: `JWT ${token}`, 'User-Agent': 'Mozilla/5.0' },
    body: form,
  })
  const data = (await res.json()) as {
    doc?: MediaDoc
    errors?: unknown
    message?: string
  }
  if (!res.ok || !data.doc) {
    throw new Error(`PATCH media/${doc.id}: ${JSON.stringify(data).slice(0, 500)}`)
  }
  return data.doc
}

async function main() {
  const token = await login()
  const docs = await listNonWebp(token)
  console.log(`non-webp media: ${docs.length} (q=${PHOTO_Q}, maxEdge=${MAX_EDGE})`)

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'osp-webp-'))
  let ok = 0
  let fail = 0

  for (const doc of docs) {
    if (!doc.url || !doc.filename) {
      console.warn('skip missing url/filename', doc.id)
      fail++
      continue
    }
    const srcExt = path.extname(doc.filename) || '.bin'
    const srcPath = path.join(tmp, `${doc.id}${srcExt}`)
    const outName = webpName(doc.filename)
    const outPath = path.join(tmp, `${doc.id}-${outName}`)

    try {
      const before = await download(doc.url, srcPath)
      convertToWebp(srcPath, outPath, doc.mimeType || '')
      const after = fs.statSync(outPath).size
      const updated = await replaceMedia(token, doc, outPath, outName)
      const pct = before > 0 ? Math.round((1 - after / before) * 100) : 0
      console.log(
        `✓ #${doc.id} ${doc.filename} → ${outName}  ${before}→${after} B (−${pct}%)  ${updated.width}x${updated.height}`,
      )
      ok++
    } catch (e) {
      console.error(`✗ #${doc.id} ${doc.filename}:`, e instanceof Error ? e.message : e)
      fail++
    }
  }

  console.log(`done ok=${ok} fail=${fail}`)
  fs.rmSync(tmp, { recursive: true, force: true })
  if (fail) process.exit(1)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
