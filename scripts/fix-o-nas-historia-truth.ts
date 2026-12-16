/**
 * Fix O nas / Historia: only authentic Kulno photos + text accuracy.
 * Reuses media: 21 team, 22 portrait, 23 parade+sztandar, 24 zastęp+Żuk, 6 akcja lokalna.
 */
const BASE = (process.env.PAYLOAD_URL || 'https://cms.ospkulno.pl').replace(/\/$/, '')
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'ospkulno@gmail.com'
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Haslo123456!'

const TEAM = 21
const PORTRAIT = 22
const PARADE = 23
const ZASTEP = 24
const AKCJA = 6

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
  const data = (await res.json()) as { token?: string }
  if (!res.ok || !data.token) throw new Error(`login failed: ${JSON.stringify(data)}`)
  return data.token
}

async function patchPage(token: string, slug: string, payload: Record<string, unknown>) {
  const auth = { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' }
  const find = await fetch(`${BASE}/api/pages?where[slug][equals]=${slug}&limit=1&depth=0`, {
    headers: auth,
  })
  const found = (await find.json()) as { docs?: { id: number }[] }
  const id = found.docs?.[0]?.id
  if (!id) throw new Error(`missing ${slug}`)
  const res = await fetch(`${BASE}/api/pages/${id}`, {
    method: 'PATCH',
    headers: auth,
    body: JSON.stringify(payload),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`patch ${slug}: ${JSON.stringify(data)}`)
  console.log('ok', slug, id)
}

async function main() {
  const token = await login()

  const oNasLayout = [
    {
      blockType: 'hero',
      eyebrow: 'OSP Kulno · gmina Kuryłówka',
      heading: 'Ochotnicza Straż Pożarna\nw Kulnie',
      text: 'Jednostka założona w 1957 roku. Od pokoleń chronimy życie, zdrowie i mienie mieszkańców Kulna oraz sąsiednich miejscowości.',
      image: ZASTEP,
      buttons: [
        { label: 'Nasza historia', href: '/historia', style: 'primary' },
        { label: 'Kontakt', href: '/kontakt', style: 'secondary' },
      ],
    },
    {
      blockType: 'stats',
      items: [
        { value: '1957', label: 'Rok powstania', accent: false },
        { value: '32', label: 'Członków w 2018 r.', accent: false },
        { value: '2004', label: 'Sztandar (kronika)', accent: true },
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
      image: TEAM,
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
          text: 'Akcje gaśnicze, lokalne podtopienia i zagrożenia miejscowe, wsparcie przy zdarzeniach w gminie — m.in. udział w działaniach powodziowych w rejonie Sandomierza w 2010 roku.',
        },
        {
          icon: 'truck',
          title: 'Sprzęt i remiza',
          text: 'Strażnica rozbudowywana od lat 50. — od drewnianej szopy, przez salę taneczną z 1977 r., po modernizacje oraz samochody GLM Żuk i GLM Lublin.',
        },
        {
          icon: 'award',
          title: 'Tradycja i wyróżnienia',
          text: 'Według kroniki jednostki w 2004 r. OSP Kulno otrzymała sztandar i srebrny Medal „Za zasługi dla pożarnictwa” (materiały gminne wskazują też na 2003 r.).',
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
        { icon: 'flame', text: 'Sztandar i srebrny Medal „Za zasługi dla pożarnictwa” (kronika: 2004)' },
        { icon: 'shield', text: 'GLM Lublin przekazany z KP PSP w Leżajsku (2009)' },
        { icon: 'users', text: 'Pokolenia druhów — od założycieli z 1957 r. po młode zastępy' },
      ],
      image: PARADE,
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
      text: 'Od motopompy „Leopoldia” i konnego zaprzęgu po GLM Lublin — zobacz, jak rosła jednostka od 1957 roku.',
      buttons: [
        { label: 'Czytaj historię', href: '/historia', style: 'primary' },
        { label: 'Kontakt', href: '/kontakt', style: 'outline' },
      ],
      image: AKCJA,
    },
  ]

  const historiaLayout = [
    {
      blockType: 'hero',
      eyebrow: 'Historia jednostki',
      heading: 'Od 1957 roku\nw służbie Kulna',
      text: 'Chronologia Ochotniczej Straży Pożarnej w Kulnie — na podstawie kroniki jednostki oraz materiałów Urzędu Gminy Kuryłówka.',
      image: PARADE,
      buttons: [
        { label: 'O nas', href: '/o-nas', style: 'primary' },
        { label: 'Kontakt', href: '/kontakt', style: 'secondary' },
      ],
    },
    {
      blockType: 'stats',
      items: [
        { value: '1957', label: 'Założenie OSP', accent: false },
        { value: '1970', label: 'Murowana strażnica', accent: false },
        { value: '1977', label: 'Sala taneczna', accent: false },
        { value: '2004', label: 'Sztandar (kronika)', accent: true },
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
      // Brak zdjęć z lat 50./60. — pokazujemy autentyczny zastęp jednostki (nie stock „historyczny”).
      image: ZASTEP,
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
      bullets: [
        { icon: 'flame', text: 'Na zdjęciu: zastęp OSP Kulno przy aucie z numerem taktycznym powiatu leżajskiego (477)' },
        { icon: 'clock', text: 'GLM Żuk od 1980 r.; wcześniej transport ciągnikiem / zaprzęgiem' },
        { icon: 'users', text: 'Zmiana pokoleniowa w zarządzie w 1991 r.' },
      ],
      image: ZASTEP,
      imagePosition: 'left',
      mutedBackground: false,
    },
    {
      blockType: 'split',
      eyebrow: '2001–2010',
      heading: 'Remont, sztandar i GLM Lublin',
      body: lexicalParagraphs(
        'W lutym 2001 roku zarząd tworzyli m.in. prezes Jan Dec i naczelnik Czesław Kargol. Dzięki staraniom naczelnika w 2002 roku strażacy otrzymali wyremontowany obiekt strażnicy. 6 kwietnia 2003 roku Jan Dec złożył rezygnację ze względu na wiek; prezesem został Tadeusz Jaśkowski. Ważne wsparcie dał ks. proboszcz Janusz Granda.',
        'Według kroniki jednostki w 2004 roku OSP Kulno otrzymała sztandar i srebrny Medal „Za zasługi dla pożarnictwa” (na stronie gminy Kuryłówka data nadania sztandaru podana jest jako czerwiec 2003). W 2006 roku prezesem został Czesław Kargol, naczelnikiem Tadeusz Jaśkowski. W 2009 roku wykonano podest od strony zachodniej; z KP PSP w Leżajsku przekazano GLM Lublin, a GLM Żuk trafił do Kolonii Polskiej.',
        '28 czerwca 2010 roku druhowie brali udział w działaniach powodziowych w rejonie Sandomierza oraz w walce z powodzią we własnej miejscowości.',
      ),
      bullets: [
        { icon: 'flame', text: 'Zdjęcie: delegacja OSP Kulno ze sztandarem, 11 listopada 2005 r.' },
        { icon: 'map', text: 'Powódź 2010 — Sandomierz i lokalne podtopienia w Kulnie' },
        { icon: 'shield', text: 'GLM Lublin z KP PSP Leżajsk (2009)' },
      ],
      image: PARADE,
      imagePosition: 'right',
      mutedBackground: true,
    },
    {
      blockType: 'split',
      eyebrow: '2011–2018',
      heading: 'Współczesny zarząd i drużyna',
      body: lexicalParagraphs(
        'W styczniu 2011 roku zarząd ukonstytuował się m.in. jako: prezes Tadeusz Jaśkowski, naczelnik Jacek Garbacz. W styczniu 2012 roku z funkcji naczelnika zrezygnował Czesław Kargol — strażak wielkiego formatu; jego miejsce zajął Jacek Garbacz.',
        'Wg stanu na 1 stycznia 2018 roku jednostka liczyła 32 członków. Zarząd: prezes Bogdan Małysa, naczelnik Andrzej Pierczyk, wiceprezes Tomasz Kargol, z-ca naczelnika Jacek Garbacz, sekretarz Marek Pierścionek, skarbnik Hubert Szabat, gospodarz Dawid Równiak, kronikarz Kamil Pierczyk. Przewodniczący KR: Grzegorz Banach.',
        'Na zdjęciu: drużyna OSP Kulno na zawodach sportowo-pożarniczych (m.in. Grzegorz Banach, Hubert Szabat, Mariusz Golik, Marek Pierścionek, Paweł Szpyt, Dawid Łaszcz, Dawid Równiak).',
      ),
      bullets: [
        { icon: 'users', text: '32 członków — stan na 1.01.2018 (ostatni potwierdzony w kronice)' },
        { icon: 'shield', text: 'Kontynuacja tradycji założycieli z 1957 roku' },
        { icon: 'flame', text: 'Gotowość bojowa i służba społeczności lokalnej' },
      ],
      image: TEAM,
      imagePosition: 'left',
      mutedBackground: false,
    },
    {
      blockType: 'split',
      eyebrow: 'Mundur galowy',
      heading: 'Reprezentacja jednostki',
      body: lexicalParagraphs(
        'Druhowie OSP Kulno występują też w mundurach galowych podczas uroczystości państwowych, kościelnych i strażackich. To część tradycji jednostki obok codziennej służby bojowej i pracy przy remizie.',
      ),
      image: PORTRAIT,
      imagePosition: 'right',
      mutedBackground: true,
    },
    {
      blockType: 'richSection',
      heading: 'Źródła i uwagi',
      body: lexicalParagraphs(
        'Tekst opracowano na podstawie kroniki „Kulno.doc” oraz artykułu o OSP Kulno na stronie Urzędu Gminy Kuryłówka (kurylowka.pl — Nasza gmina / OSP).',
        'Najważniejsza rozbieżność źródeł: data nadania sztandaru — kronika jednostki podaje 2004 r., materiały gminne: czerwiec 2003 r. Składy zarządów i daty budowy remizy są w obu źródłach zgodne w głównym zarysie.',
        'Na stronach używamy wyłącznie autentycznych zdjęć jednostki (zastęp, drużyna, delegacja ze sztandarem, akcja lokalna). Nie dysponujemy fotografiami z lat 50. i 60. — sekcje o początkach ilustrują późniejsze, potwierdzone zdjęcia OSP Kulno.',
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
      image: AKCJA,
    },
  ]

  await patchPage(token, 'o-nas', {
    title: 'O nas',
    published: true,
    description:
      'Poznaj Ochotniczą Straż Pożarną w Kulnie — jednostkę założoną w 1957 roku w gminie Kuryłówka.',
    seo: {
      title: 'O nas — OSP Kulno',
      description:
        'OSP Kulno od 1957 roku. Autentyczna historia druhów, remizy i służby w gminie Kuryłówka.',
    },
    layout: oNasLayout,
  })

  await patchPage(token, 'historia', {
    title: 'Historia',
    published: true,
    description:
      'Historia Ochotniczej Straży Pożarnej w Kulnie od 1957 roku — chronologia zgodna z kroniką i materiałami gminy.',
    seo: {
      title: 'Historia — OSP Kulno',
      description:
        'Od założenia w 1957 roku, przez salę taneczną i GLM Żuk, po sztandar i zarząd z 2018 roku.',
    },
    layout: historiaLayout,
  })
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
