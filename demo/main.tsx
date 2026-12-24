import '@/styles/base.css'
import '@/styles/shop.css'
import '@/styles/admin.css'
import './demo.css'
import { useSyncExternalStore, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Shell } from '@/components/Shell'
import { Art } from '@/components/Art'
import { filterProducts, parseFilters, publicProduct, related } from '@/lib/catalog'
import type { Settings } from '@/lib/types'
import { AdminShell, OrdersView, OverviewView, ProductsView, PromosView, RequestsView, ReviewsView } from '@/views/Admin'
import { ProductEdit, SettingsView } from '@/views/AdminEdit'
import { CheckoutView } from '@/views/Checkout'
import { HomeView } from '@/views/Home'
import { OrderView, TrackView } from '@/views/Order'
import { AccountView, CompareView, FinderView, HelpView, RepairView, SavedView, SignView, TradeView } from '@/views/Pages'
import { ProductView } from '@/views/Product'
import { ShopView } from '@/views/Shop'
import { push, route } from './router'
import Link from './shims/link'
import { data, enterAsOwner, me, OWNER } from './store'

const copy = <T,>(x: T): T => structuredClone(x)

function page(url: string): ReactNode {
  const [path, query] = url.split('?')
  const sp = Object.fromEntries(new URLSearchParams(query))
  const parts = path.split('/').filter(Boolean)
  const settings: Settings = copy(data.settings)
  const products = copy(data.products)
  const live = products.filter((p) => p.published).map(publicProduct)
  const phones = live.filter((p) => p.category === 'iphones')
  const shop = (deals: boolean) => {
    const f = { ...parseFilters(sp), ...(deals && { deal: true }) }
    const r = filterProducts(live, f)
    const brands = [...new Set(live.filter((p) => p.brand && (!f.cat || p.category === f.cat)).map((p) => p.brand))].sort()
    return <ShopView {...r} filters={f} brands={brands} settings={settings} deals={deals} />
  }
  switch (parts[0]) {
    case undefined: return <HomeView products={live} settings={settings} />
    case 'shop': return shop(false)
    case 'deals': return shop(true)
    case 'product': { const p = live.find((x) => x.slug === parts[1]); if (p) return <ProductView key={p.id} p={p} related={related(live, p)} reviews={copy(data.reviews.filter((r) => r.productId === p.id && r.status === 'approved'))} settings={settings} color={sp.color} />; break }
    case 'checkout': return <CheckoutView settings={settings} user={me} />
    case 'order': { const o = data.orders.find((x) => x.number === parts[1] && x.key === sp.key); if (o) return <OrderView order={copy(o)} settings={settings} fresh={sp.new === '1' && o.status === 'new'} />; break }
    case 'track': return <TrackView />
    case 'repair': return <RepairView settings={settings} what={sp.what} />
    case 'trade-in': return <TradeView settings={settings} phones={phones} />
    case 'help': return <HelpView settings={settings} />
    case 'saved': return <SavedView />
    case 'compare': return <CompareView phones={phones} />
    case 'finder': return <FinderView phones={phones} />
    case 'account': return me ? <AccountView user={me} orders={copy(data.orders.filter((o) => data.mine['user ' + o.id] === me!.id))} /> : <SignView hint={OWNER} />
  }
  return <div className="empty page"><div className="empty-world"><Art kind="phone-dual" color="#a3b08c" /></div><h1>This page is not here</h1><p>The link may be old, or the product is no longer sold.</p><Link className="btn" href="/shop">Open the shop</Link></div>
}

function dashboard(url: string): ReactNode {
  const [path, query] = url.split('?')
  const [, tab, id] = path.split('/').filter(Boolean)
  const d = copy(data)
  if (tab === 'orders') return <OrdersView orders={d.orders} />
  if (tab === 'products' && id) return <ProductEdit key={id} product={d.products.find((p) => p.id === id) ?? null} settings={d.settings} />
  if (tab === 'products') return <ProductsView products={d.products} categories={d.settings.categories} low={query === 'low=1'} />
  if (tab === 'requests') return <RequestsView requests={d.requests} />
  if (tab === 'reviews') return <ReviewsView reviews={d.reviews} />
  if (tab === 'promos') return <PromosView promos={d.promos} />
  if (tab === 'settings') return <SettingsView settings={d.settings} staff={d.users.filter((u) => u.role !== 'customer')} me={me!} />
  return <OverviewView orders={d.orders} products={d.products} requests={d.requests} reviews={d.reviews.filter((r) => r.status === 'pending')} />
}

function App() {
  const { url } = useSyncExternalStore(route.on, route.get)
  const admin = url.startsWith('/admin')
  // The preview skips the sign-in screen, so the dashboard is one tap away.
  if (admin && (!me || me.role === 'customer')) enterAsOwner()
  const n = (a: { status: string }[], s: string) => a.filter((x) => x.status === s).length
  return (
    <>
      {admin ? <AdminShell user={me!} badge={{ orders: n(data.orders, 'new'), requests: n(data.requests, 'new'), reviews: n(data.reviews, 'pending') }}>{dashboard(url)}</AdminShell> : <Shell settings={copy(data.settings)}>{page(url)}</Shell>}
      <Link className="peek" href={admin ? '/' : '/admin'}>{admin ? 'See the shop' : 'See the dashboard'}</Link>
    </>
  )
}

// Plain links and forms inside the shop's own code, sent through the preview's router.
addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[href^="/"]')
  if (a && !e.defaultPrevented) { e.preventDefault(); push(a.getAttribute('href')!) }
})
addEventListener('submit', (e) => {
  const f = e.target as HTMLFormElement
  const to = f.getAttribute('action')
  if (e.defaultPrevented || !to) return
  e.preventDefault()
  push(`${to}?${new URLSearchParams(new FormData(f) as unknown as Record<string, string>)}`)
})
createRoot(document.getElementById('root')!).render(<App />)
