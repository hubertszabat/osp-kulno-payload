import { redirect } from 'next/navigation'

/** CMS host only — public site is ospkulno.pl */
export const dynamic = 'force-dynamic'

export default function HomePage() {
  redirect('/admin')
}
