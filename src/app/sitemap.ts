import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'
import { allProducts, getSettings } from '@/lib/store'

export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = siteUrl()
  const [all, s] = await Promise.all([allProducts(), getSettings()])
  return [...['', '/shop', '/deals', '/repair', '/trade-in', '/finder', '/compare', '/help', '/track'].map((p) => ({ url: u + p })), ...s.categories.map((c) => ({ url: `${u}/shop?cat=${c.slug}` })), ...all.filter((p) => p.published).map((p) => ({ url: `${u}/product/${p.slug}` }))]
}
