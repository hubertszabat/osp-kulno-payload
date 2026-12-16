/**
 * Seed „O nas” + „Historia” from kulno.doc + kurylowka.pl OSP Kulno.
 * Usage: PAYLOAD_URL=https://cms.ospkulno.pl pnpm exec tsx scripts/seed-o-nas-historia-layout.ts
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'
const IMGS = process.env.KULNO_IMGS || '/tmp/kulno-doc/opt'
/** Payload folder id for ospkulno.pl/strony */
const STRONY_FOLDER = Number(process.env.STRONY_FOLDER_ID || 5)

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

async function uploadMedia(
  token: string,
  filePath: string,
  alt: string,
  folderId: number,
): Promise<number> {
  const buf = fs.readFileSync(filePath)
  const name = path.basename(filePath)
  const ext = path.extname(name).toLowerCase()
  const mime =
    ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg'
  const form = new FormData()
  form.append('file', new Blob([buf], { type: mime }), name)
  form.append('_payload', JSON.stringify({ alt, folder: folderId }))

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

async function patchPage(
  token: string,
  slug: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const auth = { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' }
  const find = await fetch(`${BASE}/api/pages?where[slug][equals]=${slug}&limit=1&depth=0`, {
    headers: auth,
  })
  const found = (await find.json()) as { docs?: { id: number }[] }
  const id = found.docs?.[0]?.id
  if (!id) throw new Error(`page ${slug} not found`)

  const res = await fetch(`${BASE}/api/pages/${id}`, {
    method: 'PATCH',
    headers: auth,
    body: JSON.stringify(payload),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`patch ${slug}: ${JSON.stringify(data)}`)
  console.log('patched', slug, 'id', id, 'blocks', (payload.layout as unknown[])?.length)
}

async function main() {
  console.log('BASE', BASE, 'IMGS', IMGS)
  const token = await login()

  const img = (name: string) => path.join(IMGS, name)

  // Reuse uploads from a previous run when present (env or known ids)
  const reuse = process.env.REUSE_MEDIA_IDS === '1'
  const team = reuse
    ? 21
    : await uploadMedia(
        token,
        img('doc-02.webp'),
        'Drużyna OSP Kulno — zawody sportowo-pożarnicze',
        STRONY_FOLDER,
      )
  const members = reuse
    ? 22
    : await uploadMedia(
        token,
        img('doc-04.webp'),
        'Członkowie OSP Kulno',
        STRONY_FOLDER,
      )
  const parade = reuse
    ? 23
    : await uploadMedia(
        token,
        img('web-foto20.webp'),
        'Delegacja OSP Kulno — uroczystość 11 listopada 2005',
        STRONY_FOLDER,
      )
  const zastęp = reuse
    ? 24
    : await uploadMedia(
        token,
        img('web-osp-kulno.webp'),
        'Zastęp OSP Kulno',
        STRONY_FOLDER,
      )

  // Reuse existing remiza/history if present (ids from CMS)
  const remiza = 11
  const historyLegacy = 8

  const oNasLayout = [
    {
      blockType: 'hero',
      eyebrow: 'OSP Kulno · gmina Kuryłówka',
      heading: 'Ochotnicza Straż Pożarna\nw Kulnie',
      text: 'Jednostka założona w 1957 roku. Od pokoleń chronimy życie, zdrowie i mienie mieszkańców Kulna oraz sąsiednich miejscowości.',
      image: zastęp,
      buttons: [
        { label: 'Nasza historia', href: '/historia', style: 'primary' },
        { label: 'Kontakt', href: '/kontakt', style: 'secondary' },
      ],
    },
    {
      blockType: 'stats',
      items: [
        { value: '1957', label: 'Rok powstania', accent: false },
        { value: '32+', label: 'Członków (2018)', accent: false },
        { value: '2004', label: 'Sztandar jednostki', accent: true },
        { value: '24/7', label: 'Gotowość bojowa', accent: false },
      ],
    },
    {
      blockType: 'split',
      eyebrow: 'Kim jesteśmy',
      heading: 'Strażacy ochotnicy z Kulna',
      body: lexicalParagraphs(
        'Ochotnicza Straż Pożarna w Kulnie powstała w 1957 roku z inicjatywy Feliksa Banacha, Jana Deca i Pantaleona Femiaka. Pierwszy zarząd tworzyli: prezes Feliks Banach, wiceprezes Pantaleon Femiak, naczelnik Jan Dec, skarbnik Ćwikła, sekretarz Jan Kruk i gospodarz Władysław Kasperek.',
        'Dziś kontynuujemy ich dziedzictwo — łączymy służbę ratowniczą z zaangażowaniem w życie społeczności gminy Kuryłówka. Remiza w Kulnie to nie tylko garaż i sprzęt, ale też miejsce spotkań, szkoleń i wspólnej pracy na rzecz mieszkańców.',
      ),
      image: team,
      imagePosition: 'right',
      mutedBackground: true,
    },
    {
      blockType: 'cards',
      heading: 'Czym się zajmujemy',
      intro: 'OSP Kulno działa na rzecz bezpieczeństwa i integracji lokalnej społeczności.',
      items: [
        {
          icon: 'flame',
          title: 'Ratownictwo',
          text: 'Akcje gaśnicze, lokalne podtopienia, wsparcie przy zdarzeniach w gminie — w tym udział w działaniach powodziowych (m.in. Sandomierz 2010).',
        },
        {
          icon: 'truck',
          title: 'Sprzęt i remiza',
          text: 'Strażnica rozbudowywana od lat 50. — od drewnianej szopy, przez salę taneczną z 1977 r., po kolejne modernizacje i samochody GLM Żuk oraz GLM Lublin.',
        },
        {
          icon: 'award',
          title: 'Tradycja i wyróżnienia',
          text: 'W 2004 roku jednostka otrzymała sztandar i srebrny Medal „Za zasługi dla pożarnictwa”.',
        },
        {
          icon: 'users',
          title: 'Społeczność',
          text: 'Uroczystości patriotyczne, zawody sportowo-pożarnicze i współpraca z mieszkańcami oraz parafią.',
        },
        {
          icon: 'shield',
          title: 'Szkolenie',
          text: 'Stałe podnoszenie kwalifikacji druhów i praca z młodym pokoleniem — od drużyn młodzieżowych po służbę bojową.',
        },
        {
          icon: 'heart',
          title: 'Służba lokalna',
          text: 'Motto: „Bogu na chwałę, ludziom na pożytek” — ochrona Kulna i okolicznych miejscowości.',
        },
      ],
    },
    {
      blockType: 'split',
      eyebrow: 'Ludzie jednostki',
      heading: 'Zarząd i druhowie',
      body: lexicalParagraphs(
        'Wg stanu na 1 stycznia 2018 roku jednostka liczyła 32 członków. W zarządzie zasiadali m.in.: prezes Bogdan Małysa, naczelnik Andrzej Pierczyk, wiceprezes Tomasz Kargol, zastępca naczelnika Jacek Garbacz, sekretarz Marek Pierścionek, skarbnik Hubert Szabat, gospodarz Dawid Równiak i kronikarz Kamil Pierczyk. Przewodniczącym Komisji Rewizyjnej był Grzegorz Banach.',
        'Wcześniejsze dekady kształtowali m.in. Jan Dec, Czesław Kargol i Tadeusz Jaśkowski — druhowie, którzy przeprowadzili jednostkę przez remonty remizy, nadanie sztandaru i modernizację sprzętu.',
      ),
      bullets: [
        { icon: 'flame', text: 'Sztandar i srebrny Medal „Za zasługi dla pożarnictwa” (2004)' },
        { icon: 'shield', text: 'GLM Lublin przekazany z KP PSP w Leżajsku (2009)' },
        { icon: 'users', text: 'Pokolenia druhów — od założycieli z 1957 r. po młode zastępy' },
      ],
      image: members,
      imagePosition: 'left',
      mutedBackground: false,
    },
    {
      blockType: 'faq',
      heading: 'Najczęściej zadawane pytania',
      items: [
        {
          question: 'Kiedy powstała OSP Kulno?',
          answer:
            'Ochotniczą Straż Pożarną w Kulnie założono w 1957 roku. Inicjatorami byli Feliks Banach, Jan Dec i Pantaleon Femiak.',
        },
        {
          question: 'Gdzie działa jednostka?',
          answer:
            'Remiza i obszar działania to miejscowość Kulno w gminie Kuryłówka (powiat leżajski, województwo podkarpackie) oraz sąsiednie miejscowości.',
        },
        {
          question: 'Jak zostać członkiem OSP Kulno?',
          answer:
            'Do jednostki może wstąpić pełnoletnia osoba w dobrym stanie zdrowia. Skontaktuj się przez stronę Kontakt lub zgłoś się do remizy — zarząd pomoże w badaniach i szkoleniu.',
        },
        {
          question: 'Gdzie przeczytać pełną historię?',
          answer:
            'Szczegółową chronologię — od pierwszej drewnianej strażnicy po sztandar i współczesny zarząd — znajdziesz na stronie Historia.',
        },
      ],
    },
    {
      blockType: 'cta',
      heading: 'Poznaj naszą historię',
      text: 'Od motopompy „Leopoldia” i konnego zaprzęgu po GLM Lublin — zobacz, jak rosła jednostka przez ponad 65 lat.',
      buttons: [
        { label: 'Czytaj historię', href: '/historia', style: 'primary' },
        { label: 'Kontakt', href: '/kontakt', style: 'outline' },
      ],
      image: remiza,
    },
  ]

  const historiaLayout = [
    {
      blockType: 'hero',
      eyebrow: 'Historia jednostki',
      heading: 'Od 1957 roku\nw służbie Kulna',
      text: 'Chronologia Ochotniczej Straży Pożarnej w Kulnie — na podstawie materiałów lokalnych i kroniki gminy Kuryłówka.',
      image: parade,
      buttons: [
        { label: 'O nas', href: '/o-nas', style: 'primary' },
        { label: 'Kontakt', href: '/kontakt', style: 'secondary' },
      ],
    },
    {
      blockType: 'stats',
      items: [
        { value: '1957', label: 'Założenie OSP', accent: false },
        { value: '1970', label: 'Nowa strażnica', accent: false },
        { value: '1977', label: 'Sala taneczna', accent: false },
        { value: '2004', label: 'Sztandar', accent: true },
      ],
    },
    {
      blockType: 'split',
      eyebrow: '1957–1970',
      heading: 'Początki i pierwsza strażnica',
      body: lexicalParagraphs(
        'Ochotniczą Straż Pożarną w Kulnie założono w 1957 roku. Na pierwszym posiedzeniu wybrano zarząd: prezes Feliks Banach, wiceprezes Pantaleon Femiak, naczelnik Jan Dec, skarbnik Ćwikła, sekretarz Jan Kruk, gospodarz Władysław Kasperek. Furmanami zostali Jan Serafin, Michał Femiak, Tadeusz Równiak i Michał Matuszak.',
        'Po utworzeniu powiatu leżajskiego jednostka otrzymała motopompę „Leopoldia” typ PO 3 oraz wyposażenie wężowe. W 1958 roku strażacy zbudowali drewnianą szopę — pierwszą strażnicę — w miejscu dzisiejszej remizy.',
        'W latach 60. kupiono cement, wylano fundamenty i wykonano 10 000 sztuk cegły cementowej. Budowę murowanej strażnicy rozpoczęto w 1968 roku, a do użytku oddano ją w 1970 roku (garaż, magazynek paliw i świetlica).',
      ),
      image: historyLegacy,
      imagePosition: 'right',
      mutedBackground: true,
    },
    {
      blockType: 'split',
      eyebrow: '1976–1991',
      heading: 'Sala taneczna, Żuk i pokoleniowa zmiana',
      body: lexicalParagraphs(
        'Za prezesa Jana Kruka rozbudowano obiekt o salę taneczną. W 1976 roku rozpoczęto prace sposobem gospodarczym; w 1977 roku oddano salę ze sceną o wartości ok. 260 tys. zł — na zabawy do Kulna ściągała młodzież z okolicznych wsi.',
        'Od 1963 roku sprzęt wożono ciągnikami Kółka Rolniczego (wcześniej zaprzęgiem konnym). W 1980 roku jednostka otrzymała GLM „Żuk”; kierowcą został Józef Łoś — naczelnik od 1970 roku, funkcjonariusz zawodowej straży. W 1986 roku konserwatorem został Józef Bucior; młodzieżowa drużyna zajęła III miejsce na zawodach rejonowych.',
        'W 1991 roku prezesem wybrano Jana Deca; wiceprezesami Stanisława Banacha (syn założyciela) i Franciszka Kruka. Naczelnikiem pozostał Czesław Kargol, skarbnikiem Dominik Krupa, gospodarzem Zygmunt Wilkos.',
      ),
      image: zastęp,
      imagePosition: 'left',
      mutedBackground: false,
    },
    {
      blockType: 'split',
      eyebrow: '2001–2010',
      heading: 'Remont, sztandar i GLM Lublin',
      body: lexicalParagraphs(
        'W lutym 2001 roku zarząd tworzyli m.in. prezes Jan Dec i naczelnik Czesław Kargol. Dzięki staraniom naczelnika w 2002 roku strażacy otrzymali wyremontowany obiekt strażnicy. 6 kwietnia 2003 roku Jan Dec złożył rezygnację ze względu na wiek; prezesem został Tadeusz Jaśkowski. Ważne wsparcie dał ks. proboszcz Janusz Granda.',
        'W 2004 roku OSP Kulno otrzymała sztandar i srebrny Medal „Za zasługi dla pożarnictwa”. W 2006 roku prezesem został Czesław Kargol, naczelnikiem Tadeusz Jaśkowski. W 2009 roku wykonano podest od strony zachodniej; z KP PSP w Leżajsku przekazano GLM Lublin, a GLM Żuk trafił do Kolonii Polskiej.',
        '28 czerwca 2010 roku druhowie brali udział w działaniach powodziowych w rejonie Sandomierza oraz walki z powodzią we własnej miejscowości.',
      ),
      image: parade,
      imagePosition: 'right',
      mutedBackground: true,
    },
    {
      blockType: 'split',
      eyebrow: '2011–dziś',
      heading: 'Współczesny zarząd i drużyna',
      body: lexicalParagraphs(
        'W styczniu 2011 roku zarząd ukonstytuował się m.in. jako: prezes Tadeusz Jaśkowski, naczelnik Jacek Garbacz. W styczniu 2012 roku z funkcji naczelnika zrezygnował Czesław Kargol — strażak wielkiego formatu; jego miejsce zajął Jacek Garbacz, a prezesem pozostał Tadeusz Jaśkowski.',
        'Wg stanu na 1 stycznia 2018 roku jednostka liczyła 32 członków. Zarząd: prezes Bogdan Małysa, naczelnik Andrzej Pierczyk, wiceprezes Tomasz Kargol, z-ca naczelnika Jacek Garbacz, sekretarz Marek Pierścionek, skarbnik Hubert Szabat, gospodarz Dawid Równiak, kronikarz Kamil Pierczyk. Przewodniczący KR: Grzegorz Banach.',
      ),
      bullets: [
        { icon: 'users', text: '32 członków jednostki (stan na 1.01.2018)' },
        { icon: 'shield', text: 'Kontynuacja tradycji założycieli z 1957 roku' },
        { icon: 'flame', text: 'Gotowość bojowa i służba społeczności lokalnej' },
      ],
      image: team,
      imagePosition: 'left',
      mutedBackground: false,
    },
    {
      blockType: 'richSection',
      heading: 'Źródła',
      body: lexicalParagraphs(
        'Tekst opracowano na podstawie kroniki „Kulno.doc” oraz artykułu o OSP Kulno na stronie Urzędu Gminy Kuryłówka (kurylowka.pl — Nasza gmina / OSP).',
        'Daty i składy zarządów podano zgodnie z dostępnymi materiałami historycznymi; niektóre zapisy w źródłach różnią się w szczegółach chronologii — w razie uzupełnień kroniki treści można zaktualizować w panelu CMS.',
      ),
    },
    {
      blockType: 'cta',
      heading: 'Dołącz do druhów',
      text: 'Chcesz kontynuować historię OSP Kulno? Skontaktuj się z zarządem — chętnie opowiemy o służbie i przyjęciu do jednostki.',
      buttons: [
        { label: 'Kontakt', href: '/kontakt', style: 'primary' },
        { label: 'O nas', href: '/o-nas', style: 'outline' },
      ],
      image: remiza,
    },
  ]

  await patchPage(token, 'o-nas', {
    title: 'O nas',
    slug: 'o-nas',
    published: true,
    pageType: 'static',
    description:
      'Poznaj Ochotniczą Straż Pożarną w Kulnie — jednostkę założoną w 1957 roku w gminie Kuryłówka.',
    seo: {
      title: 'O nas — OSP Kulno',
      description:
        'OSP Kulno od 1957 roku. Poznaj druhów, remizę, sztandar i misję jednostki w gminie Kuryłówka.',
    },
    layout: oNasLayout,
  })

  await patchPage(token, 'historia', {
    title: 'Historia',
    slug: 'historia',
    published: true,
    pageType: 'static',
    description:
      'Historia Ochotniczej Straży Pożarnej w Kulnie od 1957 roku — chronologia, remiza, sprzęt i zarządy.',
    seo: {
      title: 'Historia — OSP Kulno',
      description:
        'Od założenia w 1957 roku, przez salę taneczną i GLM Żuk, po sztandar 2004 i współczesny zarząd OSP Kulno.',
    },
    layout: historiaLayout,
  })

  console.log('done')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
