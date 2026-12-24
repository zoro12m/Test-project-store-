import { publicProduct } from '@/lib/catalog'
import { allProducts, getSettings } from '@/lib/store'
import { HomeView } from '@/views/Home'

export default async function Page() {
  const [all, settings] = await Promise.all([allProducts(), getSettings()])
  return <HomeView products={all.filter((p) => p.published).map(publicProduct)} settings={settings} />
}
