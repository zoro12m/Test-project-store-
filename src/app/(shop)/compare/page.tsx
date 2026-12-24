import { publicProduct } from '@/lib/catalog'
import { allProducts } from '@/lib/store'
import { CompareView } from '@/views/Pages'

export const metadata = { title: 'Compare iPhones', description: 'Put iPhones side by side: price, screen, storage and colours.' }
export default async function Page() {
  const all = await allProducts()
  return <CompareView phones={all.filter((p) => p.published && p.category === 'iphones').map(publicProduct)} />
}
