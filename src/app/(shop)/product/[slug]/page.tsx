import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { fromPrice, inStock, publicProduct, related } from '@/lib/catalog'
import { money } from '@/lib/format'
import { siteUrl } from '@/lib/site'
import { allProducts, getSettings, readReviews } from '@/lib/store'
import { ProductView } from '@/views/Product'

const find = cache(async (slug: string) => (await allProducts()).find((p) => p.slug === slug && p.published))
type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ color?: string | string[] }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await find((await params).slug)
  if (!p) return { title: 'Not found' }
  const price = p.mode === 'ask' ? '' : ` From ${money(fromPrice(p))}.`
  return { title: p.name, description: `${p.description}${price} Delivered across Lebanon.`, alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, siteName: 'iPhone World', images: [{ url: `/og/${p.slug}`, width: 1200, height: 630 }] }, twitter: { card: 'summary_large_image' } }
}
export default async function Page({ params, searchParams }: P) {
  const p = await find((await params).slug)
  if (!p) notFound()
  const [all, settings, reviews] = await Promise.all([allProducts(), getSettings(), readReviews(`r.product_id = $1 and r.status = 'approved'`, [p.id])])
  const { color } = await searchParams
  const url = `${siteUrl()}/product/${p.slug}`
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, url, image: p.images[0] ? new URL(p.images[0].url, siteUrl()).href : `${siteUrl()}/og/${p.slug}`,
    ...(p.brand && { brand: { '@type': 'Brand', name: p.brand } }),
    ...(p.rating.count > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating.avg, reviewCount: p.rating.count } }),
    ...(p.mode !== 'ask' && { offers: { '@type': 'AggregateOffer', priceCurrency: 'USD', lowPrice: fromPrice(p) / 100, highPrice: Math.max(...p.variants.map((v) => v.price)) / 100, offerCount: p.variants.length, availability: `https://schema.org/${inStock(p) ? 'InStock' : p.mode === 'preorder' ? 'PreOrder' : 'OutOfStock'}`, itemCondition: `https://schema.org/${p.condition === 'new' ? 'New' : 'Used'}Condition` } }),
  }
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} /><ProductView key={p.id} p={publicProduct(p)} related={related(all, p).map(publicProduct)} reviews={reviews} settings={settings} color={typeof color === 'string' ? color : undefined} /></>
}
