import { Mail, MapPin, Phone } from 'lucide-react'
import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'

import { pageMetadata } from '@/components/CmsPageView'
import { getCachedPageBySlug } from '@/lib/cached-content'

export const revalidate = false // until Payload on-demand revalidation

export async function generateMetadata(): Promise<Metadata> {
  const page = await getCachedPageBySlug('kontakt')
  return pageMetadata(page, {
    title: 'Kontakt',
    description:
      'Skontaktuj się z Ochotniczą Strażą Pożarną w Kulnie. Adres remizy, telefon alarmowy 998, e-mail oraz dane do współpracy.',
    path: '/kontakt',
  })
}

export default async function KontaktPage() {
  const page = await getCachedPageBySlug('kontakt')

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-4xl font-bold">{page?.title ?? 'Kontakt'}</h1>
      {page?.description ? <p className="mt-3 text-lg text-muted-foreground">{page.description}</p> : null}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-primary" />
            <div>
              <div className="font-semibold">Adres</div>
              <div className="text-sm text-muted-foreground">
                Kulno, gmina Kuryłówka
                <br />
                woj. podkarpackie
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-5 w-5 text-primary" />
            <div>
              <div className="font-semibold">Telefon alarmowy</div>
              <div className="text-sm text-muted-foreground">998 lub 112</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-primary" />
            <div>
              <div className="font-semibold">E-mail</div>
              <a href="mailto:kontakt@ospkulno.pl" className="text-sm text-primary hover:underline">
                kontakt@ospkulno.pl
              </a>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          {page?.content ? (
            <div className="prose prose-neutral max-w-none">
              <RichText data={page.content} />
            </div>
          ) : (
            <p className="text-muted-foreground">
              Dodatkowe informacje kontaktowe możesz uzupełnić w panelu Payload (strona ze slugiem{' '}
              <code>kontakt</code>).
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
