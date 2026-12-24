import { publicProduct } from '@/lib/catalog'
import { allProducts } from '@/lib/store'
import { FinderView } from '@/views/Pages'

export const metadata = { title: 'Choose an iPhone', description: 'Three questions, then the iPhones in stock that match.' }
export default async function Page() {
  const all = await allProducts()
  return <FinderView phones={all.filter((p) => p.published && p.category === 'iphones').map(publicProduct)} />
}
