import type { Metadata, Viewport } from 'next'
import '@/styles/base.css'
import '@/styles/shop.css'
import '@/styles/admin.css'
import { siteUrl } from '@/lib/site'

// Stock and prices change through the day, so pages are made when they are asked for.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'iPhone World: iPhones, cases and accessories in Lebanon', template: '%s | iPhone World' },
  description: 'iPhones, cases, screen glass, chargers and repairs, delivered across Lebanon. Pay when it arrives.',
  openGraph: { siteName: 'iPhone World', type: 'website', locale: 'en_LB' },
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#e2e6e7' }, { media: '(prefers-color-scheme: dark)', color: '#1c1e1d' }], viewportFit: 'cover' }

const theme = `try{var t=localStorage.getItem('iphone-world-theme')}catch(e){}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')`

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /></head><body>{children}</body></html>
}
