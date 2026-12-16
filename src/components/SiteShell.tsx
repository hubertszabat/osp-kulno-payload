'use client'

import { ChevronDown, Flame, Mail, MapPin, Menu, Phone, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

export type NavNode = {
  label: string
  href: string
  children?: NavNode[]
}

const defaultNavItems: NavNode[] = [
  { label: 'Strona główna', href: '/' },
  { label: 'O nas', href: '/o-nas' },
  { label: 'Historia', href: '/historia' },
  { label: 'Aktualności', href: '/aktualnosci' },
  { label: 'Kontakt', href: '/kontakt' },
]

function NavLink({
  item,
  className,
  onClick,
}: {
  item: { label: string; href: string }
  className?: string
  onClick?: () => void
}) {
  const pathname = usePathname()
  const isExternal = /^https?:\/\//.test(item.href)
  const active =
    item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)
  const cls =
    className ??
    `whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition hover:bg-accent hover:text-foreground ${
      active ? 'bg-accent text-foreground' : 'text-foreground/80'
    }`

  if (isExternal) {
    return (
      <a href={item.href} className={cls} onClick={onClick}>
        {item.label}
      </a>
    )
  }

  return (
    <Link href={item.href} className={cls} onClick={onClick}>
      {item.label}
    </Link>
  )
}

function SiteHeader({ navItems }: { navItems: NavNode[] }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Flame className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-xs uppercase tracking-wider text-muted-foreground sm:text-sm">
              Ochotnicza Straż Pożarna
            </span>
            <span className="block text-base sm:text-lg">OSP Kulno</span>
          </span>
        </Link>
        <nav className="hidden gap-1 lg:flex">
          {navItems.map((n) => (
            <NavLink key={n.href + n.label} item={n} />
          ))}
        </nav>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Zamknij menu' : 'Otwórz menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground transition hover:bg-accent lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <>
          <div
            className="fixed inset-0 top-[64px] z-30 bg-background/60 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="mobile-menu"
            className="fixed inset-x-0 top-[64px] z-40 max-h-[calc(100vh-64px)] overflow-y-auto border-b border-border bg-background px-4 py-3 shadow-lg lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {navItems.map((n) => (
                <li key={n.href + n.label}>
                  <NavLink
                    item={n}
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-3 py-2.5 text-base font-medium text-foreground/90 hover:bg-accent hover:text-foreground"
                  />
                </li>
              ))}
            </ul>
          </nav>
        </>
      ) : null}
    </header>
  )
}

function SiteFooter({ navItems }: { navItems: NavNode[] }) {
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 768px)')
    const update = () => setIsDesktop(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [])

  return (
    <footer className="w-full border-t border-border bg-secondary/40" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Stopka
      </h2>
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2 font-bold">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Flame className="h-5 w-5" />
              </span>
              <span>OSP Kulno</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Ochotnicza Straż Pożarna w Kulnie — w służbie mieszkańców gminy Kuryłówka od pokoleń.
            </p>
          </div>

          <details
            className="group md:col-span-3 lg:col-span-3 [&>summary]:list-none md:[&[open]>summary>svg]:rotate-180"
            open={isDesktop}
          >
            <summary className="flex cursor-pointer items-center justify-between md:cursor-default">
              <h3 className="text-sm font-semibold uppercase tracking-wider">Nawigacja</h3>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180 md:hidden" />
            </summary>
            <ul className="mt-3 space-y-2 text-sm">
              {navItems.map((n) => (
                <li key={n.href + n.label}>
                  <NavLink item={n} className="text-muted-foreground hover:text-foreground hover:underline" />
                </li>
              ))}
            </ul>
          </details>

          <details className="group md:col-span-4 lg:col-span-5 [&>summary]:list-none" open={isDesktop}>
            <summary className="flex cursor-pointer items-center justify-between md:cursor-default">
              <h3 className="text-sm font-semibold uppercase tracking-wider">Kontakt</h3>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180 md:hidden" />
            </summary>
            <address className="not-italic">
              <ul className="mt-3 space-y-3 text-sm">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="text-muted-foreground">
                    Kulno, gmina Kuryłówka,
                    <br />
                    woj. podkarpackie
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-muted-foreground">
                    Alarm:{' '}
                    <a href="tel:998" className="underline-offset-2 hover:text-foreground hover:underline">
                      998
                    </a>{' '}
                    lub{' '}
                    <a href="tel:112" className="underline-offset-2 hover:text-foreground hover:underline">
                      112
                    </a>
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-primary" />
                  <a
                    href="mailto:kontakt@ospkulno.pl"
                    className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                  >
                    kontakt@ospkulno.pl
                  </a>
                </li>
              </ul>
            </address>
          </details>
        </div>
      </div>

      <div className="w-full border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} Ochotnicza Straż Pożarna w Kulnie. Wszelkie prawa zastrzeżone.</p>
          <Link href="/admin" className="hover:text-foreground hover:underline" rel="nofollow">
            Logowanie do panelu
          </Link>
        </div>
      </div>
    </footer>
  )
}

export function SiteShell({
  children,
  navItems,
}: {
  children: React.ReactNode
  navItems?: NavNode[]
}) {
  const items = navItems?.length ? navItems : defaultNavItems
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader navItems={items} />
      <main className="flex-1">{children}</main>
      <SiteFooter navItems={items} />
    </div>
  )
}
