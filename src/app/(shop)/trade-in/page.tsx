import { publicProduct } from '@/lib/catalog'
import { allProducts, getSettings } from '@/lib/store'
import { TradeView } from '@/views/Pages'

export const metadata = { title: 'Trade in your iPhone', description: 'Get an offer for your old iPhone in Lebanon and pay less for the next one.' }
export default async function Page() {
  const all = await allProducts()
  return <TradeView settings={await getSettings()} phones={all.filter((p) => p.published && p.category === 'iphones').map(publicProduct)} />
}
