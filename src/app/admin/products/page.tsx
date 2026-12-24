import { freshProducts, getSettings } from '@/lib/store'
import { ProductsView } from '@/views/Admin'
import { staffPage } from '../guard'

export default async function Page({ searchParams }: { searchParams: Promise<{ low?: string }> }) {
  await staffPage()
  return <ProductsView products={await freshProducts()} categories={(await getSettings()).categories} low={(await searchParams).low === '1'} />
}
