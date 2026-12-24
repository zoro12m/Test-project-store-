import { parseFilters } from '@/lib/catalog'
import { shopPage } from '../shop/list'

export const metadata = { title: 'Deals', description: 'iPhones and accessories on sale at iPhone World in Lebanon.' }
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return shopPage({ ...parseFilters(await searchParams), deal: true }, true)
}
