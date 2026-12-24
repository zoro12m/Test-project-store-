import { siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'
export default function robots() {
  return { rules: { userAgent: '*', disallow: ['/admin', '/checkout', '/order/', '/account'] }, sitemap: `${siteUrl()}/sitemap.xml` }
}
