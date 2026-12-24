import { filterProducts, publicProduct, type Filters } from '@/lib/catalog'
import { allProducts, getSettings } from '@/lib/store'
import { ShopView } from '@/views/Shop'

export async function shopPage(f: Filters, deals = false) {
  const [all, settings] = await Promise.all([allProducts(), getSettings()])
  const r = filterProducts(all, f)
  const brands = [...new Set(all.filter((p) => p.published && p.brand && (!f.cat || p.category === f.cat)).map((p) => p.brand))].sort()
  return <ShopView {...r} items={r.items.map(publicProduct)} filters={f} brands={brands} settings={{ categories: settings.categories, devices: settings.devices }} deals={deals} />
}
