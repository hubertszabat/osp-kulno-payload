/**
 * Seed contact page (slug: kontakt) with layout blocks — same pattern as home.
 * Usage: PAYLOAD_URL=https://cms.ospkulno.pl SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... pnpm exec tsx scripts/seed-kontakt-layout.ts
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'

const ASSETS = path.resolve(__dirname, '../../osp-kulno-pl/src/assets')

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

async function uploadMedia(token: string, filePath: string, alt: string): Promise<number> {
  const buf = fs.readFileSync(filePath)
  const name = path.basename(filePath)
  const form = new FormData()
  form.append('file', new Blob([buf], { type: 'image/jpeg' }), name)
  form.append('_payload', JSON.stringify({ alt }))

  const res = await fetch(`${BASE}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${token}` },
    body: form,
  })
  const data = (await res.json()) as { doc?: { id: number }; errors?: unknown }
  if (!res.ok || !data.doc?.id) throw new Error(`upload ${name}: ${JSON.stringify(data)}`)
  console.log('uploaded', name, '→', data.doc.id)
  return data.doc.id
}

async function main() {
  console.log('BASE', BASE)
  const token = await login()
  const auth = { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' }

  const remiza = await uploadMedia(token, path.join(ASSETS, 'remiza.jpg'), 'Remiza OSP Kulno')
  const hero = await uploadMedia(token, path.join(ASSETS, 'hero.jpg'), 'OSP Kulno — kontakt')

  const layout = [
    {
      blockType: 'hero',
      eyebrow: 'OSP Kulno',
      heading: 'Kontakt',
      text: 'Adres remizy, telefony alarmowe i e-mail. W sytuacji zagrożenia dzwoń natychmiast pod 998 lub 112.',
      image: hero,
      buttons: [
        { label: '998 — Straż Pożarna', href: 'tel:998', style: 'primary' },
        { label: '112 — Numer alarmowy', href: 'tel:112', style: 'secondary' },
      ],
    },
    {
      blockType: 'cards',
      heading: 'Dane kontaktowe',
      intro: 'Remiza Ochotniczej Straży Pożarnej w Kulnie — gmina Kuryłówka, powiat leżajski.',
      items: [
        {
          icon: 'map',
          title: 'Adres',
          text: 'Kulno, gmina Kuryłówka, woj. podkarpackie',
        },
        {
          icon: 'phone',
          title: 'Telefon alarmowy',
          text: '998 — Straż Pożarna · 112 — numer alarmowy',
        },
        {
          icon: 'mail',
          title: 'E-mail',
          text: 'kontakt@ospkulno.pl',
        },
      ],
    },
    {
      blockType: 'split',
      eyebrow: 'Remiza',
      heading: 'Gdzie nas znaleźć',
      body: lexicalParagraphs(
        'Remiza OSP Kulno znajduje się w miejscowości Kulno w gminie Kuryłówka (powiat leżajski, województwo podkarpackie).',
        'W sprawach organizacyjnych, przyjęć do jednostki lub współpracy ze społecznością napisz na adres e-mail albo zgłoś się bezpośrednio do remizy.',
      ),
      bullets: [
        { icon: 'map', text: 'Kulno, gmina Kuryłówka, woj. podkarpackie' },
        { icon: 'phone', text: 'Alarm: 998 / 112' },
        { icon: 'mail', text: 'kontakt@ospkulno.pl' },
      ],
      image: remiza,
      imagePosition: 'right',
      mutedBackground: true,
    },
    {
      blockType: 'faq',
      heading: 'Najczęściej zadawane pytania',
      items: [
        {
          question: 'Pod jaki numer dzwonić w razie pożaru?',
          answer:
            'W razie pożaru lub innego zagrożenia dzwoń pod numer 998 (Straż Pożarna) lub 112 (numer alarmowy). Podaj dyspozytorowi dokładne miejsce zdarzenia.',
        },
        {
          question: 'Jak skontaktować się w sprawach niealarmowych?',
          answer:
            'Napisz na kontakt@ospkulno.pl albo zgłoś się do remizy w Kulnie. W sprawach pilnych związanych z zagrożeniem zawsze używaj 998 lub 112.',
        },
        {
          question: 'Jak zostać druhą lub druhem OSP Kulno?',
          answer:
            'Do jednostki może wstąpić pełnoletnia osoba w dobrym stanie zdrowia. Skontaktuj się z zarządem przez e-mail lub osobiście w remizie — pomożemy przejść przez badania, szkolenie podstawowe i kurs KPP.',
        },
      ],
    },
    {
      blockType: 'cta',
      heading: 'W razie zagrożenia',
      text: 'W sytuacji pożaru, wypadku lub zagrożenia życia natychmiast dzwoń pod numer alarmowy. Nie zwlekaj — każda minuta ma znaczenie.',
      buttons: [
        { label: '998 — Straż Pożarna', href: 'tel:998', style: 'primary' },
        { label: 'Napisz e-mail', href: 'mailto:kontakt@ospkulno.pl', style: 'outline' },
      ],
      image: remiza,
    },
  ]

  const find = await fetch(
    `${BASE}/api/pages?where[slug][equals]=kontakt&limit=1&depth=0`,
    { headers: auth },
  )
  const found = (await find.json()) as { docs?: { id: number }[] }
  const existingId = found.docs?.[0]?.id

  const payload = {
    title: 'Kontakt',
    slug: 'kontakt',
    published: true,
    pageType: 'static',
    description: 'Skontaktuj się z OSP Kulno — adres remizy, telefony alarmowe 998/112 i e-mail.',
    seo: {
      title: 'Kontakt — OSP Kulno',
      description:
        'Adres remizy OSP Kulno, telefony alarmowe 998 i 112 oraz e-mail kontakt@ospkulno.pl. Gmina Kuryłówka, Podkarpacie.',
    },
    layout,
  }

  const url = existingId ? `${BASE}/api/pages/${existingId}` : `${BASE}/api/pages`
  const method = existingId ? 'PATCH' : 'POST'
  const res = await fetch(url, { method, headers: auth, body: JSON.stringify(payload) })
  const data = await res.json()
  if (!res.ok) throw new Error(`save kontakt failed: ${JSON.stringify(data).slice(0, 800)}`)
  console.log(
    existingId ? 'updated' : 'created',
    'kontakt page',
    (data as { doc?: { id: number } }).doc?.id,
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
