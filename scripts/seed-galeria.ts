/**
 * Seed gallery: folder + menu + sample albums + media ALT with years.
 * Usage: pnpm exec tsx scripts/seed-galeria.ts
 */
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'

async function login(): Promise<string> {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const data = (await res.json()) as { token?: string }
  if (!res.ok || !data.token) throw new Error(`login: ${JSON.stringify(data)}`)
  return data.token
}

async function patch(
  token: string,
  path: string,
  body: Record<string, unknown>,
  method: 'POST' | 'PATCH' = 'POST',
) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `JWT ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${method} ${path}: ${JSON.stringify(data)}`)
  return data as { doc?: { id: number }; docs?: { id: number }[] }
}

async function main() {
  const token = await login()
  const auth = { Authorization: `JWT ${token}` }

  // Ensure galeria media folder under ospkulno.pl
  const foldersRes = await fetch(`${BASE}/api/payload-folders?limit=50&depth=0`, {
    headers: auth,
  })
  const folders = (await foldersRes.json()) as {
    docs: { id: number; name: string; folder?: number | { id: number } | null }[]
  }
  const domain = folders.docs.find((f) => f.name === 'ospkulno.pl' && !f.folder)
  if (!domain) throw new Error('missing ospkulno.pl folder')
  let galeriaFolder = folders.docs.find(
    (f) =>
      f.name === 'galeria' &&
      (typeof f.folder === 'object' ? f.folder?.id : f.folder) === domain.id,
  )
  if (!galeriaFolder) {
    const created = await patch(token, '/api/payload-folders', {
      name: 'galeria',
      folder: domain.id,
      folderType: ['media'],
    })
    galeriaFolder = { id: created.doc!.id, name: 'galeria' }
    console.log('created folder galeria', galeriaFolder.id)
  } else {
    console.log('folder galeria exists', galeriaFolder.id)
  }

  // ALT texts with years
  const alts: Record<number, string> = {
    21: 'Drużyna OSP Kulno na gminnych zawodach sportowo-pożarniczych, 2015 r. (m.in. G. Banach, H. Szabat, M. Golik, M. Pierścionek)',
    22: 'Druh OSP Kulno w mundurze galowym — portret z kroniki jednostki, ok. 2018 r.',
    23: 'Delegacja OSP Kulno ze sztandarem podczas uroczystości 11 listopada 2005 r. (m.in. T. Jaśkowski, Cz. Kargol, Wł. Giereś)',
    24: 'Zastęp OSP Kulno przy aucie GLM (nr taktyczny 477, powiat leżajski) — zdjęcie sprzed 2009 r. (okres GLM Żuk)',
    6: 'Akcja lokalna OSP — usuwanie skutków wichury (powalone drzewo na drodze) w okolicy Kulna',
  }
  for (const [id, alt] of Object.entries(alts)) {
    await patch(token, `/api/media/${id}`, { alt }, 'PATCH')
    console.log('alt', id)
  }

  // Menu item Galeria (position 3, between Historia and Aktualności)
  const menuRes = await fetch(
    `${BASE}/api/menu-items?where[label][equals]=Galeria&limit=1&depth=0`,
    { headers: auth },
  )
  const menuFound = (await menuRes.json()) as { docs: { id: number }[] }
  if (menuFound.docs[0]) {
    await patch(
      token,
      `/api/menu-items/${menuFound.docs[0].id}`,
      {
        label: 'Galeria',
        linkType: 'albums',
        href: '/galeria',
        location: 'header',
        position: 3,
        visible: true,
      },
      'PATCH',
    )
    console.log('menu Galeria updated')
  } else {
    await patch(token, '/api/menu-items', {
      label: 'Galeria',
      linkType: 'albums',
      href: '/galeria',
      location: 'header',
      position: 3,
      visible: true,
    })
    console.log('menu Galeria created')
  }
  // shift Kontakt/Aktualności if needed — Aktualności stays 4, Kontakt 5

  async function upsertAlbum(body: Record<string, unknown>) {
    const slug = String(body.slug)
    const find = await fetch(
      `${BASE}/api/albums?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0`,
      { headers: auth },
    )
    const found = (await find.json()) as { docs: { id: number }[] }
    if (found.docs[0]) {
      await patch(token, `/api/albums/${found.docs[0].id}`, body, 'PATCH')
      console.log('album updated', slug, found.docs[0].id)
      return found.docs[0].id
    }
    const created = await patch(token, '/api/albums', body)
    console.log('album created', slug, created.doc?.id)
    return created.doc!.id
  }

  await upsertAlbum({
    title: '11 listopada — delegacja ze sztandarem',
    slug: '11-listopada-2005',
    year: 2005,
    published: true,
    excerpt:
      'Delegacja OSP Kulno ze sztandarem podczas uroczystości Narodowego Święta Niepodległości.',
    cover: 23,
    photos: [{ image: 23 }, { image: 24 }],
  })

  await upsertAlbum({
    title: 'Zawody sportowo-pożarnicze',
    slug: 'zawody-2015',
    year: 2015,
    published: true,
    excerpt: 'Drużyna OSP Kulno na gminnych zawodach sportowo-pożarniczych.',
    cover: 21,
    photos: [{ image: 21 }, { image: 22 }],
  })

  await upsertAlbum({
    title: 'Służba lokalna — zagrożenia miejscowe',
    slug: 'sluzba-lokalna',
    year: 2024,
    published: true,
    excerpt: 'Usuwanie skutków wichury — powalone drzewo na drodze w okolicy Kulna.',
    cover: 6,
    photos: [{ image: 6 }],
  })

  console.log('done')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
