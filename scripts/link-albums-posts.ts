/**
 * Link albums ↔ news posts + create missing story posts for sample albums.
 */
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'

function lexical(...paragraphs: string[]) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      children: paragraphs.map((text) => ({
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        children: [{ type: 'text', text, detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
        direction: 'ltr',
        textStyle: '',
        textFormat: 0,
      })),
      direction: 'ltr',
    },
  }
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

async function api(
  token: string,
  method: string,
  path: string,
  body?: Record<string, unknown>,
) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `JWT ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${method} ${path}: ${JSON.stringify(data)}`)
  return data as { doc?: { id: number; slug?: string }; docs?: { id: number; slug?: string }[] }
}

async function upsertPost(
  token: string,
  slug: string,
  body: Record<string, unknown>,
): Promise<number> {
  const find = await api(
    token,
    'GET',
    `/api/posts?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0`,
  )
  const id = find.docs?.[0]?.id
  if (id) {
    await api(token, 'PATCH', `/api/posts/${id}`, body)
    console.log('post updated', slug, id)
    return id
  }
  const created = await api(token, 'POST', '/api/posts', { ...body, slug })
  console.log('post created', slug, created.doc?.id)
  return created.doc!.id
}

async function main() {
  const token = await login()

  // 1) Służba lokalna ↔ existing post
  const lokalnaPostId = 2
  await api(token, 'PATCH', '/api/albums/3', { relatedPost: lokalnaPostId })
  await api(token, 'PATCH', `/api/posts/${lokalnaPostId}`, {
    relatedAlbum: 3,
    gallery: [{ image: 6 }],
  })
  console.log('linked sluzba-lokalna ↔ post 2')

  // 2) 11 listopada 2005 — create story post
  const post2005 = await upsertPost(token, '11-listopada-2005-delegacja-osp-kulno', {
    title: '11 listopada 2005 — delegacja OSP Kulno ze sztandarem',
    status: 'published',
    publishedAt: '2005-11-11T12:00:00.000Z',
    excerpt:
      'Delegacja druhów OSP Kulno ze sztandarem jednostki podczas uroczystości Narodowego Święta Niepodległości.',
    cover: 23,
    content: lexical(
      '11 listopada 2005 roku delegacja Ochotniczej Straży Pożarnej w Kulnie wzięła udział w uroczystościach Narodowego Święta Niepodległości.',
      'Druhowie wystąpili w mundurach galowych ze sztandarem jednostki — nadanym w 2004 roku (według kroniki) wraz ze srebrnym Medalem „Za zasługi dla pożarnictwa”.',
      'Na zdjęciu m.in.: Tadeusz Jaśkowski, Czesław Kargol, Dariusz Serafin, L. Kruk, Tomasz Kargol, Jacek Serafin i Władysław Giereś.',
      'Pełną galerię zdjęć z tego dnia znajdziesz w albumie Galerii.',
    ),
    gallery: [{ image: 23 }, { image: 24 }],
    relatedAlbum: 1,
  })
  await api(token, 'PATCH', '/api/albums/1', { relatedPost: post2005 })

  // 3) Zawody 2015
  const post2015 = await upsertPost(token, 'zawody-sportowo-pozarnicze-2015', {
    title: 'Zawody sportowo-pożarnicze 2015 — drużyna OSP Kulno',
    status: 'published',
    publishedAt: '2015-07-05T14:00:00.000Z',
    excerpt:
      'Drużyna OSP Kulno na gminnych zawodach sportowo-pożarniczych — trening, dyscyplina i wspólna rywalizacja.',
    cover: 21,
    content: lexical(
      'W 2015 roku drużyna Ochotniczej Straży Pożarnej w Kulnie wystąpiła na gminnych zawodach sportowo-pożarniczych.',
      'Na zdjęciu m.in.: Grzegorz Banach, Hubert Szabat, Mariusz Golik, Marek Pierścionek, Paweł Szpyt, Dawid Łaszcz i Dawid Równiak.',
      'Zawody to okazja do sprawdzenia sprawności, integracji druhów i promocji służby ochotniczej wśród mieszkańców gminy Kuryłówka.',
      'Więcej zdjęć — w albumie w Galerii.',
    ),
    gallery: [{ image: 21 }, { image: 22 }],
    relatedAlbum: 2,
  })
  await api(token, 'PATCH', '/api/albums/2', { relatedPost: post2015 })

  console.log('done')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
