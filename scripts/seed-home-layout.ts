/**
 * Seed homepage (slug: home) with layout blocks matching the previous hard-coded front.
 * Usage: PAYLOAD_URL=https://cms.ospkulno.pl SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... pnpm exec tsx scripts/seed-home-layout.ts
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

  const hero = await uploadMedia(token, path.join(ASSETS, 'hero.jpg'), 'Wóz OSP Kulno przed remizą')
  const history = await uploadMedia(token, path.join(ASSETS, 'history-osp.jpg'), 'Historyczne zdjęcie strażaków')
  const training = await uploadMedia(
    token,
    path.join(ASSETS, 'firefighters-training.jpg'),
    'Ćwiczenia druhów OSP Kulno',
  )
  const community = await uploadMedia(token, path.join(ASSETS, 'community.jpg'), 'Festyn OSP Kulno')
  const remiza = await uploadMedia(token, path.join(ASSETS, 'remiza.jpg'), 'Remiza OSP Kulno')

  const layout = [
    {
      blockType: 'hero',
      eyebrow: 'Bogu na chwałę, ludziom na pożytek',
      heading: 'Ochotnicza Straż Pożarna\nw Kulnie',
      text: 'Od pokoleń stoimy na straży bezpieczeństwa mieszkańców naszej miejscowości. Ratownictwo, prewencja i służba społeczności — 24 godziny na dobę.',
      image: hero,
      buttons: [
        { label: 'Poznaj nas', href: '/o-nas', style: 'primary' },
        { label: 'Aktualności', href: '/aktualnosci', style: 'secondary' },
        { label: 'Kontakt', href: '/kontakt', style: 'ghost' },
      ],
    },
    {
      blockType: 'stats',
      items: [
        { value: '75+', label: 'Lat tradycji', accent: false },
        { value: '30+', label: 'Aktywnych druhów', accent: false },
        { value: '24/7', label: 'Gotowość bojowa', accent: true },
        { value: '100+', label: 'Akcji rocznie', accent: false },
      ],
    },
    {
      blockType: 'posts',
      heading: 'Aktualności OSP Kulno',
      intro: 'Relacje z akcji ratowniczo-gaśniczych, ćwiczeń i wydarzeń w gminie Kuryłówka.',
      limit: 3,
    },
    {
      blockType: 'cards',
      heading: 'Czym zajmuje się Ochotnicza Straż Pożarna w Kulnie',
      intro:
        'OSP Kulno to nie tylko działania ratowniczo-gaśnicze. Jesteśmy częścią lokalnej społeczności — uczymy, pomagamy i integrujemy mieszkańców gminy Kuryłówka.',
      items: [
        {
          icon: 'flame',
          title: 'Akcje ratowniczo-gaśnicze',
          text: 'Gaszenie pożarów, usuwanie skutków wichur, wypadków drogowych i lokalnych podtopień.',
        },
        {
          icon: 'shield',
          title: 'Prewencja i edukacja',
          text: 'Spotkania w szkołach, pokazy sprzętu i nauka pierwszej pomocy dla najmłodszych.',
        },
        {
          icon: 'truck',
          title: 'Sprzęt i wyposażenie',
          text: 'Nowoczesny średni samochód ratowniczo-gaśniczy oraz sprzęt do działań specjalistycznych.',
        },
        {
          icon: 'heart',
          title: 'Pomoc sąsiedzka',
          text: 'Wsparcie mieszkańców przy zdarzeniach lokalnych i sytuacjach kryzysowych.',
        },
        {
          icon: 'calendar',
          title: 'Wydarzenia społeczne',
          text: 'Festyny, zawody sportowo-pożarnicze, uroczystości patriotyczne i kościelne.',
        },
        {
          icon: 'award',
          title: 'Tradycja i wartości',
          text: 'Kontynuujemy dziedzictwo druhów, którzy zakładali jednostkę dziesiątki lat temu.',
        },
      ],
    },
    {
      blockType: 'split',
      eyebrow: 'Pokolenia w służbie',
      heading: 'Tradycja OSP Kulno — pokolenia druhów',
      body: lexicalParagraphs(
        'Od konnego wozu sikawkowego, przez pierwsze motopompy, aż po nowoczesne pojazdy ratowniczo-gaśnicze — kolejne pokolenia druhów dbały o to, by mieszkańcy Kulna mogli czuć się bezpiecznie.',
        'Dziś łączymy doświadczenie starszych druhów z energią i wyszkoleniem młodego pokolenia. To zobowiązanie wobec naszych poprzedników i wobec mieszkańców.',
      ),
      image: history,
      imagePosition: 'left',
      mutedBackground: true,
    },
    {
      blockType: 'split',
      eyebrow: 'Gotowość bojowa',
      heading: 'Wyszkolenie i gotowość bojowa druhów OSP Kulno',
      body: lexicalParagraphs(
        'Regularnie podnosimy kwalifikacje na kursach KPP, ratownictwa technicznego oraz ćwiczeniach poligonowych. Każdy druh w podziale bojowym posiada aktualne badania lekarskie i przeszkolenie zgodne z wymogami KSRG.',
      ),
      bullets: [
        { icon: 'clock', text: 'Średni czas wyjazdu zastępu: poniżej 8 minut od alarmu' },
        { icon: 'users', text: 'Stała grupa operacyjna oraz Młodzieżowa Drużyna Pożarnicza' },
        { icon: 'map', text: 'Obszar działania: Kulno i sąsiednie miejscowości gminy Kuryłówka' },
      ],
      image: training,
      imagePosition: 'right',
      mutedBackground: false,
    },
    {
      blockType: 'split',
      eyebrow: 'Razem z mieszkańcami',
      heading: 'OSP Kulno w społeczności gminy Kuryłówka',
      body: lexicalParagraphs(
        'Festyny rodzinne, Dzień Strażaka, zawody sportowo-pożarnicze, uroczystości państwowe i kościelne — to wszystko dzieje się dzięki zaangażowaniu druhów i wsparciu mieszkańców Kulna. Bez Was nie bylibyśmy tym, kim jesteśmy.',
      ),
      image: community,
      imagePosition: 'left',
      mutedBackground: true,
    },
    {
      blockType: 'richSection',
      heading: 'Ochotnicza Straż Pożarna w Kulnie — kim jesteśmy',
      body: lexicalParagraphs(
        'Ochotnicza Straż Pożarna w Kulnie (OSP Kulno) to jednostka ratowniczo-gaśnicza działająca w miejscowości Kulno, w gminie Kuryłówka, powiat leżajski, województwo podkarpackie.',
        'Jako ochotnicza straż pożarna łączymy tradycję z nowoczesnością. Posiadamy średni samochód ratowniczo-gaśniczy oraz sprzęt do działań specjalistycznych.',
        'Naszą misją — zgodnie z mottem „Bogu na chwałę, ludziom na pożytek” — jest ochrona życia, zdrowia i mienia mieszkańców Kulna oraz sąsiednich miejscowości. Działamy 24 godziny na dobę, 7 dni w tygodniu.',
      ),
    },
    {
      blockType: 'faq',
      heading: 'Najczęściej zadawane pytania',
      items: [
        {
          question: 'Czym zajmuje się OSP Kulno?',
          answer:
            'Ochotnicza Straż Pożarna w Kulnie prowadzi działania ratowniczo-gaśnicze, ratownictwo techniczne, prewencję przeciwpożarową, edukację oraz organizuje wydarzenia społeczne dla mieszkańców gminy Kuryłówka.',
        },
        {
          question: 'Jak zostać strażakiem ochotnikiem w OSP Kulno?',
          answer:
            'Do OSP Kulno może wstąpić każda pełnoletnia osoba w dobrym stanie zdrowia. Wystarczy zgłosić się do remizy w Kulnie lub skontaktować z zarządem — pomożemy przejść przez badania, szkolenie podstawowe i kurs KPP.',
        },
        {
          question: 'Gdzie znajduje się remiza OSP Kulno?',
          answer:
            'Remiza OSP Kulno znajduje się w miejscowości Kulno w gminie Kuryłówka, powiat leżajski, województwo podkarpackie.',
        },
        {
          question: 'Pod jaki numer dzwonić w razie pożaru?',
          answer:
            'W razie pożaru lub innego zagrożenia dzwoń pod numer 998 (Straż Pożarna) lub 112 (numer alarmowy). Podaj dyspozytorowi dokładne miejsce zdarzenia.',
        },
      ],
    },
    {
      blockType: 'cta',
      heading: 'W razie zagrożenia',
      text: 'W sytuacji pożaru, wypadku lub zagrożenia życia natychmiast dzwoń pod numer alarmowy. Nie zwlekaj — każda minuta ma znaczenie.',
      buttons: [
        { label: '998 — Straż Pożarna', href: 'tel:998', style: 'primary' },
        { label: '112 — Numer alarmowy', href: 'tel:112', style: 'outline' },
      ],
      image: remiza,
    },
  ]

  // find existing home
  const find = await fetch(
    `${BASE}/api/pages?where[slug][equals]=home&limit=1&depth=0`,
    { headers: auth },
  )
  const found = (await find.json()) as { docs?: { id: number }[] }
  const existingId = found.docs?.[0]?.id

  const payload = {
    title: 'Strona główna',
    slug: 'home',
    published: true,
    pageType: 'static',
    description:
      'Oficjalna strona Ochotniczej Straży Pożarnej w Kulnie (gmina Kuryłówka). Działamy 24/7.',
    layout,
  }

  const url = existingId ? `${BASE}/api/pages/${existingId}` : `${BASE}/api/pages`
  const method = existingId ? 'PATCH' : 'POST'
  const res = await fetch(url, { method, headers: auth, body: JSON.stringify(payload) })
  const data = await res.json()
  if (!res.ok) throw new Error(`save home failed: ${JSON.stringify(data).slice(0, 800)}`)
  console.log(existingId ? 'updated' : 'created', 'home page', (data as { doc?: { id: number } }).doc?.id)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
