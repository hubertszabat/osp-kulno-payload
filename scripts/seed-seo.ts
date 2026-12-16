/**
 * Full SEO pass: globals, pages, posts, OG images, home copy.
 * Usage: pnpm exec tsx scripts/seed-seo.ts
 */
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'

/** Authentic unit photo for OG (not AI remiza/hero). */
const OG_IMAGE = 24 // zastęp OSP Kulno
const OG_ONAS = 21
const OG_HISTORIA = 23
const OG_KONTAKT = 11 // remiza — still AI but better than nothing for kontakt; prefer 24 if needed
const OG_HOME = 24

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

async function api(token: string, method: string, path: string, body?: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `JWT ${token}`,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${method} ${path}: ${JSON.stringify(data).slice(0, 600)}`)
  return data as Record<string, unknown>
}

function lexicalParagraphs(...paragraphs: string[]) {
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

async function main() {
  const token = await login()

  // —— Global SEO ——
  await api(token, 'POST', '/api/globals/seo', {
    titleTemplate: '%s — OSP Kulno',
    defaultTitle: 'OSP Kulno — Ochotnicza Straż Pożarna w Kulnie | gmina Kuryłówka',
    defaultDescription:
      'Oficjalna strona Ochotniczej Straży Pożarnej w Kulnie (gmina Kuryłówka, powiat leżajski). Aktualności, historia od 1957 r., galeria zdjęć, kontakt z remizą. Gotowość bojowa 24/7.',
    defaultOgImage: OG_HOME,
    keywords:
      'OSP Kulno, Ochotnicza Straż Pożarna Kulno, straż pożarna Kulno, OSP Kuryłówka, straż pożarna Kuryłówka, remiza Kulno, druhowie OSP Kulno, ratownictwo Leżajsk, Podkarpacie OSP',
    twitterCard: 'summary_large_image',
  })
  console.log('seo global ok')

  // —— Home: SEO + layout keyword polish ——
  const homeFind = (await api(
    token,
    'GET',
    '/api/pages?where[slug][equals]=home&limit=1&depth=2',
  )) as { docs?: { id: number; layout?: Record<string, unknown>[] }[] }
  const home = homeFind.docs?.[0]
  if (!home) throw new Error('home missing')

  const layout = Array.isArray(home.layout) ? structuredClone(home.layout) : []
  for (const block of layout) {
    const bt = block.blockType
    if (bt === 'hero') {
      block.eyebrow = 'Ochotnicza Straż Pożarna · gmina Kuryłówka'
      block.heading = 'OSP Kulno — strażacy ochotnicy\nw służbie mieszkańców'
      block.text =
        'Ochotnicza Straż Pożarna w Kulnie chroni życie i mienie od 1957 roku. Ratownictwo, prewencja i służba społeczności gminy Kuryłówka — 24 godziny na dobę.'
      block.image = OG_HOME
    }
    if (bt === 'posts') {
      block.heading = 'Aktualności OSP Kulno'
      block.intro =
        'Relacje z akcji ratowniczo-gaśniczych, ćwiczeń i wydarzeń Ochotniczej Straży Pożarnej w Kulnie oraz gminy Kuryłówka.'
    }
    if (bt === 'cards' && typeof block.heading === 'string' && String(block.heading).includes('Czym')) {
      block.heading = 'Czym zajmuje się OSP Kulno — Ochotnicza Straż Pożarna w Kulnie'
      block.intro =
        'OSP Kulno to jednostka ochotnicza w gminie Kuryłówka (powiat leżajski). Gasimy pożary, pomagamy przy wichurach i podtopieniach, edukujemy i wspieramy lokalną społeczność.'
    }
    if (bt === 'richSection') {
      block.heading = 'Ochotnicza Straż Pożarna w Kulnie — oficjalna strona jednostki'
      block.body = lexicalParagraphs(
        'OSP Kulno (Ochotnicza Straż Pożarna w Kulnie) działa w miejscowości Kulno, gmina Kuryłówka, powiat leżajski, województwo podkarpackie. Jednostka powstała w 1957 roku i od pokoleń służy mieszkańcom.',
        'Na tej stronie znajdziesz aktualności z remizy, historię jednostki, galerię zdjęć oraz dane kontaktowe. W razie pożaru lub zagrożenia dzwoń natychmiast pod 998 lub 112.',
        'Motto druhów: „Bogu na chwałę, ludziom na pożytek” — ochrona życia, zdrowia i mienia mieszkańców Kulna oraz sąsiednich miejscowości.',
      )
    }
    if (bt === 'faq' && Array.isArray(block.items)) {
      block.heading = 'OSP Kulno — najczęściej zadawane pytania'
    }
    if (bt === 'cta') {
      block.heading = 'Pożar lub zagrożenie? Dzwoń natychmiast'
      block.text =
        'W sytuacji pożaru, wypadku lub zagrożenia życia w Kulnie i okolicy dzwoń pod numer alarmowy Straży Pożarnej. Każda minuta ma znaczenie.'
    }
  }

  await api(token, 'PATCH', `/api/pages/${home.id}`, {
    title: 'Strona główna',
    description:
      'OSP Kulno — Ochotnicza Straż Pożarna w Kulnie (gmina Kuryłówka). Aktualności, historia, galeria i kontakt. Gotowość 24/7.',
    seo: {
      title: 'OSP Kulno — Ochotnicza Straż Pożarna w Kulnie | gmina Kuryłówka',
      description:
        'Oficjalna strona OSP Kulno. Ochotnicza Straż Pożarna w Kulnie (gmina Kuryłówka, powiat leżajski) — aktualności, historia od 1957 r., galeria, kontakt z remizą. Ratownictwo 24/7.',
      image: OG_HOME,
    },
    layout,
  })
  console.log('home seo + copy ok')

  // —— Static pages SEO ——
  const pageSeo: Record<
    string,
    { title: string; description: string; image: number; descriptionField?: string }
  > = {
    'o-nas': {
      title: 'O nas — OSP Kulno | Ochotnicza Straż Pożarna w Kulnie',
      description:
        'Poznaj Ochotniczą Straż Pożarną w Kulnie: powstanie 1957, druhowie, remiza, sztandar i misja jednostki w gminie Kuryłówka (powiat leżajski).',
      image: OG_ONAS,
      descriptionField:
        'OSP Kulno od 1957 roku — kim jesteśmy, czym się zajmujemy i jak dołączyć do druhów w gminie Kuryłówka.',
    },
    historia: {
      title: 'Historia OSP Kulno od 1957 — chronologia jednostki',
      description:
        'Historia Ochotniczej Straży Pożarnej w Kulnie: pierwsza strażnica, sala taneczna 1977, GLM Żuk i Lublin, sztandar, powódź 2010 i zarządy. Gmina Kuryłówka.',
      image: OG_HISTORIA,
      descriptionField:
        'Chronologia OSP Kulno od założenia w 1957 roku — remiza, sprzęt, sztandar i ludzie jednostki.',
    },
    kontakt: {
      title: 'Kontakt OSP Kulno — remiza, telefon 998 / 112',
      description:
        'Kontakt z Ochotniczą Strażą Pożarną w Kulnie: adres remizy w gminie Kuryłówka, e-mail i numery alarmowe 998 oraz 112. W zagrożeniu dzwoń natychmiast.',
      image: OG_HOME,
      descriptionField:
        'Adres remizy OSP Kulno, telefony alarmowe i e-mail. W razie pożaru dzwoń 998 lub 112.',
    },
  }

  for (const [slug, seo] of Object.entries(pageSeo)) {
    const found = (await api(
      token,
      'GET',
      `/api/pages?where[slug][equals]=${slug}&limit=1&depth=0`,
    )) as { docs?: { id: number }[] }
    const id = found.docs?.[0]?.id
    if (!id) {
      console.warn('skip missing page', slug)
      continue
    }
    await api(token, 'PATCH', `/api/pages/${id}`, {
      description: seo.descriptionField || seo.description,
      seo: {
        title: seo.title,
        description: seo.description,
        image: seo.image,
      },
    })
    console.log('page seo', slug)
  }

  // —— Posts SEO (all published) ——
  const posts = (await api(
    token,
    'GET',
    '/api/posts?where[status][equals]=published&limit=50&depth=0',
  )) as { docs?: { id: number; title: string; slug: string; excerpt?: string; cover?: number }[] }

  for (const p of posts.docs || []) {
    const title = `${p.title} — aktualności OSP Kulno`
    const description =
      (p.excerpt && p.excerpt.trim()) ||
      `Relacja Ochotniczej Straży Pożarnej w Kulnie: ${p.title}. Aktualności OSP Kulno, gmina Kuryłówka.`
    const coverId =
      typeof p.cover === 'number'
        ? p.cover
        : p.cover && typeof p.cover === 'object' && 'id' in (p.cover as object)
          ? Number((p.cover as { id: number }).id)
          : OG_HOME
    await api(token, 'PATCH', `/api/posts/${p.id}`, {
      seo: {
        title: title.slice(0, 70),
        description: description.slice(0, 160),
        image: coverId || OG_HOME,
        keywords: 'OSP Kulno, aktualności, Ochotnicza Straż Pożarna Kulno, Kuryłówka',
      },
    })
    console.log('post seo', p.slug)
  }

  // Improve media ALT for OG sources if thin
  await api(token, 'PATCH', `/api/media/${OG_HOME}`, {
    alt: 'Zastęp OSP Kulno — Ochotnicza Straż Pożarna w Kulnie (powiat leżajski), zdjęcie jednostki',
  })

  console.log('done')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
