'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useDeferredValue, useEffect, useRef, useState, type ReactNode } from 'react'
import { searchProducts } from '@/actions/shop'
import { cartCount, cartTotal, shop, switchTheme, useReady, useShop } from '@/lib/client'
import { money, plural, waLink } from '@/lib/format'
import type { Product, Settings } from '@/lib/types'
import { Art } from './Art'
import { Icon, WhatsApp } from './Icon'
import { Pic, Price, Qty } from './ui'

const NAV = [['/shop', 'Shop'], ['/shop?cat=iphones', 'iPhones'], ['/deals', 'Deals'], ['/repair', 'Repair'], ['/trade-in', 'Trade in'], ['/track', 'Track order']] as const

export function Logo() {
  return <Link href="/" className="logo" aria-label="iPhone World, home"><img className="on-light" src="/brand/wordmark-on-light.png" alt="" width="839" height="279" /><img className="on-dark" src="/brand/wordmark-on-dark.png" alt="" width="839" height="279" /></Link>
}

export function ThemeButton() {
  return <button type="button" className="icon-btn theme" aria-label="Switch between light and dark" onClick={(e) => switchTheme(e.currentTarget)}><Icon n="moon" /><Icon n="sun" /></button>
}

export function openDialog(name: 'cart' | 'search' | 'menu') {
  document.querySelector<HTMLDialogElement>(`dialog[data-name=${name}]`)?.showModal()
}
function Panel({ name, label, children, className }: { name: string; label: string; children: ReactNode; className?: string }) {
  return (
    <dialog data-name={name} aria-label={label} className={'panel ' + (className ?? '')} onClick={(e) => { if (e.target === e.currentTarget || (e.target as Element).closest('a')) e.currentTarget.close() }}>
      <div className="panel-in"><header><h2>{label}</h2><form method="dialog"><button className="icon-btn" aria-label="Close"><Icon n="close" /></button></form></header>{children}</div>
    </dialog>
  )
}

function Cart() {
  const { cart } = useShop()
  return (
    <Panel name="cart" label="Your cart" className="side">
      {cart.length === 0 ? (
        <div className="empty"><div className="empty-world"><Art kind="case-clear" /></div><p>Nothing here yet. Start with a case, or see what fits your iPhone.</p><Link className="btn" href="/shop">Open the shop</Link></div>
      ) : (<>
        <ul className="lines">{cart.map((l) => (
          <li key={l.variantId}>
            <Link href={`/product/${l.slug}`} className="thumb">{l.image ? <img src={l.image} alt="" /> : <Art kind={l.art} color={l.hex} />}</Link>
            <div><b>{l.name}</b><small>{l.label}</small><Qty name={l.name} value={l.qty} max={l.max} onChange={(n) => shop.qty(l.variantId, n)} /></div>
            <span className="line-price">{money(l.price * l.qty)}</span>
          </li>))}</ul>
        <footer><p><span>Subtotal</span><b key={cartTotal(cart)} className="bump">{money(cartTotal(cart))}</b></p><small>Delivery is added at checkout.</small><Link href="/checkout" className="btn wide">Go to checkout</Link></footer>
      </>)}
    </Panel>
  )
}

function Search() {
  const router = useRouter()
  const [text, setText] = useState('')
  const late = useDeferredValue(text.trim())
  const [found, setFound] = useState<{ q: string; items: Product[] }>({ q: '', items: [] })
  useEffect(() => {
    if (late.length < 2) return
    let live = true
    const t = setTimeout(() => { searchProducts(late).then((items) => { if (live) setFound({ q: late, items }) }).catch(() => {}) }, 160)
    return () => { live = false; clearTimeout(t) }
  }, [late])
  return (
    <Panel name="search" label="Search the shop" className="top">
      <form role="search" className="search" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; e.currentTarget.closest('dialog')?.close(); router.push(`/shop?q=${encodeURIComponent(text.trim())}`) }}>
        <Icon n="search" /><input autoFocus type="search" aria-label="Search" placeholder="Try: clear case 18 pro" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn small">Search</button>
      </form>
      {late.length >= 2 && found.q === late && (found.items.length
        ? <ul className="found">{found.items.map((p, i) => <li key={p.id} style={{ animationDelay: `${i * 35}ms` }}><Link href={`/product/${p.slug}`}><span className="thumb"><Pic p={p} hex={p.variants[0]?.hex} /></span><b>{p.name}</b><Price p={p} /></Link></li>)}</ul>
        : <p className="muted">Nothing matches “{late}”. Try fewer words, or just the model of your iPhone.</p>)}
    </Panel>
  )
}

export function Shell({ settings, children }: { settings: Pick<Settings, 'store' | 'announcement' | 'categories'>; children: ReactNode }) {
  const path = usePathname()
  const s = useShop()
  const ready = useReady()
  const n = ready ? cartCount(s.cart) : 0
  const { store } = settings
  const head = useRef<HTMLElement>(null)
  useEffect(() => {
    const on = () => head.current?.classList.toggle('stuck', scrollY > 24)
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !(e.target as Element).closest('input,textarea,select'))) { e.preventDefault(); openDialog('search') } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      {settings.announcement && <p className="notice">{settings.announcement}</p>}
      <header className="head" ref={head}>
        <Logo />
        <nav aria-label="Main">{NAV.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{label}</Link>)}</nav>
        <div className="head-tools">
          <button type="button" className="icon-btn" aria-label="Search" onClick={() => openDialog('search')}><Icon n="search" /></button>
          <ThemeButton />
          <Link href="/account" className="icon-btn hide-s" aria-label="Account"><Icon n="user" /></Link>
          <Link href="/saved" className="icon-btn hide-s" aria-label="Saved items"><Icon n="heart" />{ready && s.saved.length > 0 && <i>{s.saved.length}</i>}</Link>
          <button type="button" className="icon-btn hide-s" data-cart aria-label={`Cart, ${plural(n, 'item')}`} onClick={() => openDialog('cart')}><Icon n="bag" />{n > 0 && <i key={n}>{n}</i>}</button>
          <button type="button" className="icon-btn show-s" aria-label="Menu" onClick={() => openDialog('menu')}><Icon n="menu" /></button>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="foot">
        <svg className="foot-arcs" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path pathLength="1" d="M-20 420C120 120 420 -40 760 -60" /><path pathLength="1" d="M160 440C560 460 980 300 1230 40" /></svg>
        <div className="foot-in">
          <img src="/brand/wordmark-on-dark.png" alt="iPhone World" width="839" height="279" loading="lazy" />
          <nav aria-label="Categories"><h2>Shop</h2>{settings.categories.map((c) => <Link key={c.slug} href={`/shop?cat=${c.slug}`}>{c.name}</Link>)}</nav>
          <nav aria-label="Help"><h2>Help</h2><Link href="/finder">Choose an iPhone</Link><Link href="/compare">Compare iPhones</Link><Link href="/track">Track an order</Link><Link href="/help">Warranty and returns</Link><Link href="/help#contact">Contact us</Link><Link href="/account">Your account</Link></nav>
          {(store.phone || store.whatsapp || store.address || store.hours) && <address><h2>Visit</h2>{store.address && <p>{store.mapsUrl ? <a href={store.mapsUrl}>{store.address}</a> : store.address}</p>}{store.hours && <p>{store.hours}</p>}{store.phone && <p><a href={`tel:${store.phone}`}>{store.phone}</a></p>}{store.instagram && <p><a href={store.instagram}>Instagram</a></p>}{store.facebook && <p><a href={store.facebook}>Facebook</a></p>}{store.tiktok && <p><a href={store.tiktok}>TikTok</a></p>}</address>}
          <p className="legal">iPhone World is an independent shop. iPhone, AirPods and Apple Watch are trademarks of Apple Inc., which does not run or endorse this shop.</p>
        </div>
      </footer>
      <nav className="tabs" aria-label="Quick links">
        <Link href="/" aria-current={path === '/' ? 'page' : undefined}><Icon n="home" />Home</Link>
        <Link href="/shop" aria-current={path === '/shop' ? 'page' : undefined}><Icon n="grid" />Shop</Link>
        <Link href="/saved" aria-current={path === '/saved' ? 'page' : undefined}><span className="with-i"><Icon n="heart" />{ready && s.saved.length > 0 && <i>{s.saved.length}</i>}</span>Saved</Link>
        <button type="button" data-cart onClick={() => openDialog('cart')}><span className="with-i"><Icon n="bag" />{n > 0 && <i key={n}>{n}</i>}</span>Cart</button>
      </nav>
      {store.whatsapp && !path.startsWith('/checkout') && <a className="wa-float" href={waLink(store.whatsapp, 'Hello iPhone World, I have a question.')} aria-label="Ask us on WhatsApp"><WhatsApp size={28} /></a>}
      <Cart />
      <Search />
      <Panel name="menu" label="Menu" className="side"><nav className="menu-list">{[...NAV, ['/finder', 'Choose an iPhone'], ['/compare', 'Compare iPhones'], ['/help', 'Help and contact'], ['/account', 'Your account']].map(([href, label], i) => <Link key={href} href={href} style={{ animationDelay: `${i * 30}ms` }}>{label}</Link>)}</nav></Panel>
    </div>
  )
}
