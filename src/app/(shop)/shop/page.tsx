import type { Metadata } from 'next'
import { parseFilters } from '@/lib/catalog'
import { getSettings } from '@/lib/store'
import { shopPage } from './list'

type P = { searchParams: Promise<Record<string, string | string[] | undefined>> }
export async function generateMetadata({ searchParams }: P): Promise<Metadata> {
  const f = parseFilters(await searchParams)
  const cat = (await getSettings()).categories.find((c) => c.slug === f.cat)
  const title = [cat?.name ?? (f.q ? `Search: ${f.q}` : 'Shop'), f.device && `for ${f.device}`].filter(Boolean).join(' ')
  const extra = f.q || f.brand || f.min != null || f.max != null || f.stock || f.sort || f.cond
  return { title, description: `${title} at iPhone World, delivered across Lebanon. Pay when it arrives.`, robots: extra ? { index: false } : undefined, alternates: { canonical: '/shop' + (cat ? `?cat=${cat.slug}` : '') } }
}
export default async function Page({ searchParams }: P) { return shopPage(parseFilters(await searchParams)) }
