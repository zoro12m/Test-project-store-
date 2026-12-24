'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as api from '@/actions/admin'
import { signOut } from '@/actions/shop'
import { Icon, WhatsApp } from '@/components/Icon'
import { ThemeButton } from '@/components/Shell'
import { Pic } from '@/components/ui'
import { fromPrice, NEXT_STATUS, variantLabel } from '@/lib/catalog'
import { calm } from '@/lib/client'
import { dayTime, money, plural, waLink } from '@/lib/format'
import { STATUS_LABEL, type Order, type OrderStatus, type Product, type Promo, type RequestKind, type Result, type Review, type ShopRequest, type User } from '@/lib/types'

export const KIND: Record<RequestKind, string> = { repair: 'Repair', tradein: 'Trade-in', preorder: 'Pre-order', price: 'Price question', restock: 'Back in stock', message: 'Message' }

/** Runs a staff action, shows what went wrong, and refreshes the page when it worked. */
export function useAct() {
  const router = useRouter()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const act = async <T extends object>(id: string, fn: () => Promise<Result<T>>, then?: (r: T) => void) => {
    setBusy(id); setError('')
    const r = await fn().catch(() => ({ ok: false as const, error: 'No connection. Nothing was saved.' }))
    setBusy('')
    if (!r.ok) { setError(r.error); return false }
    then?.(r)
    router.refresh()
    return true
  }
  return { act, busy, error, note: error ? <p className="error toast" role="alert">{error}<button type="button" className="icon-btn" aria-label="Close" onClick={() => setError('')}><Icon n="close" size={16} /></button></p> : null }
}

const TABS = [['/admin', 'Overview', 'home'], ['/admin/orders', 'Orders', 'bag'], ['/admin/products', 'Products', 'box'], ['/admin/requests', 'Requests', 'chat'], ['/admin/reviews', 'Reviews', 'star'], ['/admin/promos', 'Codes', 'tag'], ['/admin/settings', 'Settings', 'gear']] as const

export function AdminShell({ user, badge, children }: { user: User; badge: Record<string, number>; children: ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  // Orders arrive while the page is open, so look again every half minute.
  useEffect(() => { const t = setInterval(() => { if (!document.hidden && !document.activeElement?.closest('form')) router.refresh() }, 30_000); return () => clearInterval(t) }, [router])
  const seen = useRef(badge.orders ?? 0)
  const [ping, setPing] = useState(0)
  useEffect(() => { const n = badge.orders ?? 0; if (n > seen.current) setPing(n - seen.current); seen.current = n }, [badge.orders])
  return (
    <div className="admin">
      <nav className="rail-nav" aria-label="Dashboard"><Link href="/admin" className="rail-logo"><img src="/brand/icon-192.png" alt="iPhone World dashboard" width="40" height="40" /></Link>
        {TABS.map(([href, label, icon]) => { const on = href === '/admin' ? path === href : path.startsWith(href); const n = badge[href.split('/')[2] ?? ''] ?? 0; return <Link key={href} href={href} aria-current={on ? 'page' : undefined}><Icon n={icon} /><span>{label}</span>{n > 0 && <i>{n}</i>}</Link> })}
        <a href="/" className="rail-end"><Icon n="out" /><span>Open shop</span></a>
      </nav>
      <div className="admin-main"><div className="admin-top"><ThemeButton /><span>{user.name}</span><button type="button" className="btn small ghost" onClick={async () => { await signOut(); router.push('/'); router.refresh() }}>Sign out</button></div>{children}</div>
      {ping > 0 && <p className="toast new-order" role="status"><Icon n="bag" />{plural(ping, 'new order')} <Link href="/admin/orders" className="link" onClick={() => setPing(0)}>Look</Link><button type="button" className="icon-btn" aria-label="Close" onClick={() => setPing(0)}><Icon n="close" size={16} /></button></p>}
    </div>
  )
}

function Count({ to, show }: { to: number; show: (n: number) => string }) {
  const [n, set] = useState(to)
  const from = useRef(0)
  useEffect(() => {
    if (calm()) return set(to)
    const a = from.current
    const t0 = performance.now()
    let raf = requestAnimationFrame(function step(t) { const k = Math.min(1, (t - t0) / 700); set(Math.round(a + (to - a) * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step); else from.current = to })
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <>{show(n)}</>
}

const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Beirut' })
const nice = (n: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, n))); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= n) ?? n }

function Chart({ days, mode }: { days: { key: string; label: string; orders: number; sales: number }[]; mode: 'orders' | 'sales' }) {
  const [hot, setHot] = useState<number | null>(null)
  const val = (d: (typeof days)[number]) => (mode === 'orders' ? d.orders : d.sales / 100)
  const peak = Math.max(1, ...days.map(val))
  const top = mode === 'orders' ? Math.max(5, Math.ceil(peak)) : nice(peak)
  const dots = mode === 'orders' && top <= 14
  return (
    <div className={'chart ' + (dots ? 'dotted' : 'bars')} onPointerLeave={() => setHot(null)}>
      <div className="chart-y" aria-hidden="true"><span>{mode === 'orders' ? top : money(top * 100)}</span><span>0</span></div>
      <div className="chart-cols" role="img" aria-label={`${mode === 'orders' ? 'Orders' : 'Sales'} per day. The table view lists every value.`}>
        {days.map((d, i) => (
          <div key={d.key} className={'col' + (i === days.length - 1 ? ' today' : '') + (hot === i ? ' hot' : '')} onPointerEnter={() => setHot(i)} style={{ '--i': i } as React.CSSProperties}>
            {dots ? Array.from({ length: top }, (_, k) => <i key={k} className={k < d.orders ? 'on' : ''} style={{ '--k': k } as React.CSSProperties} />) : <b style={{ height: `${(val(d) / top) * 100}%` }} />}
            {(days.length <= 7 || i % 5 === days.length % 5 - 1 || i === days.length - 1) && <small>{d.label}</small>}
          </div>
        ))}
      </div>
      {hot != null && <div className="tip" style={{ left: `${((hot + 0.5) / days.length) * 100}%` }}><b>{days[hot].label}</b>{plural(days[hot].orders, 'order')}<br />{money(days[hot].sales)}</div>}
    </div>
  )
}

const hello = (o: Order, to?: OrderStatus) => {
  const s = to ?? o.status
  const line = { new: 'we received your order', confirmed: 'your order is confirmed', out: 'your order is on the way', delivered: 'your order was delivered. Thank you', cancelled: 'your order was cancelled' }[s]
  return waLink(o.phone, `Hello ${o.name.split(' ')[0]}, ${line}: ${o.number}, ${money(o.total)}${o.delivery == null ? ' plus delivery' : ''}.\n${location.origin}/order/${o.number}?key=${o.key}`)
}
const DO: Record<string, string> = { confirmed: 'Confirm', out: 'Send out', delivered: 'Mark delivered', cancelled: 'Cancel order' }

export function OverviewView({ orders, products, requests, reviews }: { orders: Order[]; products: Product[]; requests: ShopRequest[]; reviews: Review[] }) {
  const { act, busy, note } = useAct()
  const [span, setSpan] = useState(7)
  const [mode, setMode] = useState<'orders' | 'sales' | 'table'>('orders')
  const [done, setDone] = useState<string[]>([])
  const days = useMemo(() => {
    const real = orders.filter((o) => o.status !== 'cancelled')
    return Array.from({ length: span }, (_, i) => {
      const d = new Date(Date.now() - (span - 1 - i) * 864e5)
      const key = dayKey(d)
      const mine = real.filter((o) => dayKey(new Date(o.createdAt)) === key)
      return { key, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Beirut' }), orders: mine.length, sales: mine.reduce((s, o) => s + o.subtotal - o.discount, 0) }
    })
  }, [orders, span])
  const total = days.reduce((s, d) => ({ orders: s.orders + d.orders, sales: s.sales + d.sales }), { orders: 0, sales: 0 })
  const waiting = orders.filter((o) => o.status === 'new')
  const asks = requests.filter((r) => r.status === 'new')
  const low = products.filter((p) => p.mode === 'stock').flatMap((p) => p.variants.filter((v) => v.stock <= 2).map((v) => ({ p, v }))).sort((a, b) => b.p.sold - a.p.sold)
  const best = [...products].filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 5)
  const n = waiting.length + asks.length + reviews.length
  const confirm = (o: Order) => act(o.id, () => api.setOrderStatus(o.id, 'confirmed'), () => setDone((d) => [...d, o.id]))
  return (
    <div className="over">{note}
      <h1>Overview</h1>
      <section className="pane main-pane" aria-label="Orders and sales">
        <header><div className="seg" role="group" aria-label="Period">{[[1, 'Today'], [7, '7 days'], [30, '30 days']].map(([d, l]) => <button key={d} type="button" aria-pressed={span === d} onClick={() => setSpan(d as number)}>{l}</button>)}</div>
          <div className="seg" role="group" aria-label="Show">{(['orders', 'sales', 'table'] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m[0].toUpperCase() + m.slice(1)}</button>)}</div></header>
        <div className="main-num"><div><strong><Count to={mode === 'sales' ? total.sales : total.orders} show={(x) => (mode === 'sales' ? money(Math.round(x / 100) * 100) : String(x))} /></strong><p>{mode === 'sales' ? `from ${plural(total.orders, 'order')}, before delivery` : `${total.orders === 1 ? 'order' : 'orders'} worth ${money(total.sales)}`}</p></div>
          {mode === 'table' ? <div className="scroll chart-table"><table><thead><tr><th>Day</th><th>Orders</th><th>Sales</th></tr></thead><tbody>{[...days].reverse().map((d) => <tr key={d.key}><td>{d.label}</td><td>{d.orders}</td><td>{money(d.sales)}</td></tr>)}</tbody></table></div> : span === 1 ? <ul className="today">{orders.filter((o) => dayKey(new Date(o.createdAt)) === dayKey(new Date())).slice(0, 6).map((o) => <li key={o.id}><b>{o.number}</b><span>{o.name}</span><span className={'status s-' + o.status}>{STATUS_LABEL[o.status]}</span><b>{money(o.total)}</b></li>)}</ul> : <Chart key={span + mode} days={days} mode={mode} />}</div>
      </section>
      <section className="pane needs" aria-labelledby="needs-h"><header><h2 id="needs-h">Needs you <i key={n} className="lime-n">{n}</i></h2></header>
        {n === 0 && <p className="muted">All clear. New orders and messages land here.</p>}
        <ul>{waiting.slice(0, 6).map((o) => <li key={o.id} className={busy === o.id || done.includes(o.id) ? 'glow' : ''}><small>{o.number}, {dayTime(o.createdAt)}</small><b>{o.name}, {o.zone}</b><span>{plural(o.items.reduce((s, i) => s + i.qty, 0), 'item')} for {money(o.total)}</span><div><button type="button" className="btn small" disabled={!!busy} onClick={() => confirm(o)}>Confirm</button><Wa o={o} /></div></li>)}
          {asks.slice(0, 5).map((r) => <li key={r.id}><small>{KIND[r.kind]}, {dayTime(r.createdAt)}</small><b>{r.name}</b><span>{r.data.product || r.data.model || r.data.message}</span><div><Link className="btn small ghost" href="/admin/requests">Open</Link></div></li>)}
          {reviews.length > 0 && <li><b>{plural(reviews.length, 'review')} to read</b><div><Link className="btn small ghost" href="/admin/reviews">Open</Link></div></li>}</ul>
      </section>
      <section className="pane" aria-labelledby="low-h"><header><h2 id="low-h">Running out</h2><Link className="link" href="/admin/products?low=1">See all {low.length}</Link></header>{low.length ? <ul className="mini">{low.slice(0, 6).map(({ p, v }) => <li key={v.id}><span className="thumb"><Pic p={p} color={v.color} hex={v.hex} /></span><div><b>{p.name}</b><small>{variantLabel(v)}</small></div><Stock v={v} name={p.name} /></li>)}</ul> : <p className="muted">Everything has more than 2 in stock.</p>}</section>
      <section className="pane" aria-labelledby="best-h"><header><h2 id="best-h">Best sellers, all time</h2></header><ul className="bests">{best.map((p) => <li key={p.id}><span>{p.name}</span><b>{p.sold}</b><i style={{ width: `${(p.sold / best[0].sold) * 100}%` }} /></li>)}</ul></section>
    </div>
  )
}

function Wa({ o, to }: { o: Order; to?: OrderStatus }) {
  const [href, set] = useState('#')
  useEffect(() => set(hello(o, to)), [o, to])
  return <a className="btn small ghost" href={href} target="_blank" rel="noreferrer"><WhatsApp size={16} />WhatsApp</a>
}

function Stock({ v, name }: { v: Product['variants'][number]; name: string }) {
  const [n, set] = useState(v.stock)
  const [was, setWas] = useState(v.stock)
  if (was !== v.stock) { setWas(v.stock); set(v.stock) }
  const move = async (by: number) => { set((x) => Math.max(0, x + by)); const r = await api.adjustStock(v.id, by).catch(() => null); if (r?.ok) set(r.stock); else set((x) => Math.max(0, x - by)) }
  return <div className={'qty small' + (n === 0 ? ' zero' : '')}><button type="button" aria-label={`One less ${name}`} onClick={() => move(-1)} disabled={n === 0}><Icon n="minus" size={14} /></button><output>{n}</output><button type="button" aria-label={`One more ${name}`} onClick={() => move(1)}><Icon n="plus" size={14} /></button></div>
}

export function OrdersView({ orders }: { orders: Order[] }) {
  const { act, busy, note } = useAct()
  const [tab, setTab] = useState<string>('open')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState('')
  const [ask, setAsk] = useState('')
  const match = (o: Order) => !q || `${o.number} ${o.name} ${o.phone} ${o.address}`.toLowerCase().includes(q.toLowerCase().trim())
  const inTab = (o: Order, t: string) => (t === 'all' ? true : t === 'open' ? ['new', 'confirmed', 'out'].includes(o.status) : o.status === t)
  const list = orders.filter((o) => match(o) && inTab(o, tab))
  return (
    <div>{note}<div className="admin-head"><h1>Orders</h1><div className="search"><Icon n="search" size={18} /><input type="search" aria-label="Search orders" placeholder="Number, name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div className="seg wrap" role="group" aria-label="Status">{[['open', 'Open'], ['new', 'Received'], ['confirmed', 'Confirmed'], ['out', 'On the way'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'], ['all', 'All']].map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l} {orders.filter((o) => inTab(o, k)).length}</button>)}</div>
      {!list.length && <p className="pane muted">No orders here.</p>}
      <ul className="rows">{list.map((o) => { const next = NEXT_STATUS[o.status].filter((s) => s !== 'cancelled')[0] as OrderStatus | undefined; return (
        <li key={o.id} className={'pane row' + (open === o.id ? ' open' : '')}>
          <button type="button" className="row-top" aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? '' : o.id)}><span><b>{o.number}</b><small>{dayTime(o.createdAt)}</small></span><span><b>{o.name}</b><small>{o.zone}</small></span><span className={'status s-' + o.status}>{STATUS_LABEL[o.status]}</span><span className="end"><b>{money(o.total)}</b><small>{o.paid ? 'Paid' : o.payment === 'cod' ? 'Cash due' : 'Whish due'}</small></span><Icon n="down" size={18} /></button>
          <div className={'fold' + (open === o.id ? ' open' : '')}><div inert={open !== o.id}><div className="row-more">
            <ul className="mini">{o.items.map((i, k) => <li key={k}><span className="thumb"><Pic p={{ art: i.art, images: i.image ? [{ url: i.image }] : [] }} hex={i.hex} /></span><div><b>{i.qty} x {i.name}</b><small>{i.label}</small></div><span>{money(i.qty * i.unit)}</span></li>)}</ul>
            <div><p><a className="link" href={`tel:${o.phone}`}>{o.phone}</a><br />{o.address || 'Picks up from the shop'}{o.notes && <><br /><em>“{o.notes}”</em></>}</p>
              {o.promo && <p>Code {o.promo}, {money(o.discount)} off</p>}
              <p>Delivery: {o.delivery == null ? 'not agreed yet' : money(o.delivery)}</p>
              {o.delivery == null && ['new', 'confirmed'].includes(o.status) && <form className="inline" onSubmit={(e) => { e.preventDefault(); const n = Number(new FormData(e.currentTarget).get('fee')); act(o.id, () => api.setOrderDelivery(o.id, Math.round(n * 100))) }}><input name="fee" type="number" min="0" step="0.5" aria-label="Delivery fee in dollars" placeholder="Fee in $" required /><button className="btn small ghost">Set fee</button></form>}
              <div className="actions">{next && <button type="button" className="btn small" disabled={busy === o.id} onClick={() => act(o.id, () => api.setOrderStatus(o.id, next))}>{DO[next]}</button>}<Wa o={o} /><a className="btn small ghost" href={`/order/${o.number}?key=${o.key}`}>Receipt</a>
                {o.status !== 'cancelled' && <button type="button" className="btn small ghost" onClick={() => act(o.id, () => api.setOrderPaid(o.id, !o.paid))}>{o.paid ? 'Mark not paid' : 'Mark paid'}</button>}
                {NEXT_STATUS[o.status].includes('cancelled') && (ask === o.id ? <><button type="button" className="btn small danger" onClick={() => act(o.id, () => api.setOrderStatus(o.id, 'cancelled'), () => setAsk(''))}>Yes, cancel and restock</button><button type="button" className="btn small ghost" onClick={() => setAsk('')}>Keep it</button></> : <button type="button" className="btn small ghost" onClick={() => setAsk(o.id)}>Cancel order</button>)}</div></div>
          </div></div></div>
        </li>) })}</ul>
    </div>
  )
}

export function ProductsView({ products, low, categories }: { products: Product[]; low?: boolean; categories: { slug: string; name: string }[] }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [onlyLow, setLow] = useState(!!low)
  const list = products.filter((p) => (!cat || p.category === cat) && (!q || `${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase().trim())) && (!onlyLow || (p.mode === 'stock' && p.variants.some((v) => v.stock <= 2)))).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const [open, setOpen] = useState('')
  return (
    <div><div className="admin-head"><h1>Products</h1><div className="search"><Icon n="search" size={18} /><input type="search" aria-label="Search products" placeholder="Name or brand" value={q} onChange={(e) => setQ(e.target.value)} /></div><Link href="/admin/products/new" className="btn"><Icon n="plus" size={18} />Add product</Link></div>
      <div className="seg wrap" role="group" aria-label="Category"><button type="button" aria-pressed={!cat} onClick={() => setCat('')}>All {products.length}</button>{categories.map((c) => <button key={c.slug} type="button" aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</button>)}<button type="button" aria-pressed={onlyLow} onClick={() => setLow(!onlyLow)}>Running out</button></div>
      {!list.length && <p className="pane muted">No products here. Change the filter, or add one.</p>}
      <ul className="rows">{list.map((p) => { const n = p.variants.reduce((s, v) => s + v.stock, 0); return (
        <li key={p.id} className={'pane row' + (open === p.id ? ' open' : '')}><div className="row-top prod"><span className="thumb"><Pic p={p} hex={p.variants[0]?.hex} /></span><span><b>{p.name}</b><small>{!p.published ? 'Hidden' : p.mode === 'ask' ? 'Price on request' : p.mode === 'preorder' ? 'Pre-order' : 'On sale'}, {p.sold} sold</small></span><span className="end"><b>{money(fromPrice(p))}</b><small>{plural(p.variants.length, 'option')}</small></span>
          <button type="button" className={'btn small ghost' + (n === 0 ? ' zero' : '')} aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? '' : p.id)}>{n} in stock</button><Link href={`/admin/products/${p.id}`} className="btn small">Edit</Link></div>
          <div className={'fold' + (open === p.id ? ' open' : '')}><div inert={open !== p.id}><ul className="mini cols">{p.variants.map((v) => <li key={v.id}><i className="sw" style={{ background: v.hex }} /><div><b>{variantLabel(v) || 'Standard'}</b><small>{money(v.price)}</small></div><Stock v={v} name={variantLabel(v) || p.name} /></li>)}</ul></div></div></li>) })}</ul>
    </div>
  )
}

export function RequestsView({ requests }: { requests: ShopRequest[] }) {
  const { act, note } = useAct()
  const [tab, setTab] = useState('open')
  const list = requests.filter((r) => (tab === 'open' ? r.status !== 'done' : tab === 'done' ? r.status === 'done' : r.kind === tab && r.status !== 'done'))
  const NAME: Record<string, string> = { problem: 'Problem', model: 'iPhone', details: 'Details', storage: 'Storage', battery: 'Battery health', shape: 'Condition', wants: 'Wants', product: 'Product', message: 'Message' }
  return (
    <div>{note}<h1>Requests</h1><div className="seg wrap" role="group" aria-label="Show">{[['open', 'Open'], ...Object.entries(KIND), ['done', 'Done']].map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      {!list.length && <p className="pane muted">Nothing here. Repairs, trade-ins, reservations and messages land on this page.</p>}
      <ul className="cards">{list.map((r) => <li key={r.id} className={'pane req ' + r.status}><small>{KIND[r.kind]}, {dayTime(r.createdAt)}</small><h2>{r.name}</h2><dl>{Object.entries(r.data).filter(([k, v]) => v && k !== 'slug').map(([k, v]) => <div key={k}><dt>{NAME[k] ?? k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="actions"><a className="btn small" href={waLink(r.phone, `Hello ${r.name.split(' ')[0]}, this is iPhone World about your ${KIND[r.kind].toLowerCase()} request${r.data.product || r.data.model ? ` for ${r.data.product || r.data.model}` : ''}.`)} target="_blank" rel="noreferrer" onClick={() => r.status === 'new' && act(r.id, () => api.setRequestStatus(r.id, 'contacted'))}><WhatsApp size={16} />Reply</a><a className="btn small ghost" href={`tel:${r.phone}`}>{r.phone}</a><button type="button" className="btn small ghost" onClick={() => act(r.id, () => api.setRequestStatus(r.id, r.status === 'done' ? 'new' : 'done'))}>{r.status === 'done' ? 'Reopen' : 'Done'}</button></div></li>)}</ul></div>
  )
}

export function ReviewsView({ reviews }: { reviews: Review[] }) {
  const { act, note } = useAct()
  return <div>{note}<h1>Reviews</h1><p className="muted">Only people whose order was delivered can write one. Nothing shows in the shop until you publish it.</p>{!reviews.length && <p className="pane muted">No reviews yet.</p>}<ul className="cards">{reviews.map((r) => <li key={r.id} className="pane"><small>{r.productName}, {dayTime(r.createdAt)}</small><h2>{r.rating} of 5, {r.name}</h2><p>{r.body}</p><div className="actions"><span className="status">{r.status === 'pending' ? 'Waiting' : r.status === 'approved' ? 'Published' : 'Hidden'}</span>{r.status !== 'approved' && <button type="button" className="btn small" onClick={() => act(r.id, () => api.setReviewStatus(r.id, 'approved'))}>Publish</button>}{r.status !== 'rejected' && <button type="button" className="btn small ghost" onClick={() => act(r.id, () => api.setReviewStatus(r.id, 'rejected'))}>Hide</button>}</div></li>)}</ul></div>
}

export function PromosView({ promos }: { promos: Promo[] }) {
  const { act, note } = useAct()
  const form = useRef<HTMLFormElement>(null)
  return (
    <div>{note}<h1>Discount codes</h1>
      <form className="pane form" ref={form} onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget); const g = (k: string) => String(f.get(k) ?? ''); const kind = g('kind') as Promo['kind']
        act('new', () => api.savePromo({ code: g('code'), kind, value: Math.round(Number(g('value')) * (kind === 'fixed' ? 100 : 1)), min: Math.round(Number(g('min') || 0) * 100), expiresAt: g('until') ? new Date(g('until') + 'T23:59:59+02:00').toISOString() : null, maxUses: g('max') ? Number(g('max')) : null, uses: 0, active: true }), () => form.current?.reset())
      }}><div className="six"><div className="field"><label htmlFor="p1">Code</label><input id="p1" name="code" required placeholder="NEWYEAR" /></div><div className="field"><label htmlFor="p2">Type</label><div className="select"><select id="p2" name="kind"><option value="percent">Percent off</option><option value="fixed">Dollars off</option></select><Icon n="down" size={18} /></div></div><div className="field"><label htmlFor="p3">Amount</label><input id="p3" name="value" type="number" min="1" step="1" required /></div><div className="field"><label htmlFor="p4">Smallest order, $</label><input id="p4" name="min" type="number" min="0" /></div><div className="field"><label htmlFor="p5">Last day</label><input id="p5" name="until" type="date" /></div><div className="field"><label htmlFor="p6">Total uses</label><input id="p6" name="max" type="number" min="1" /></div></div><button className="btn">Save code</button></form>
      <ul className="cards">{promos.map((p) => <li key={p.code} className="pane"><h2>{p.code}</h2><p>{p.kind === 'percent' ? `${p.value}% off` : `${money(p.value)} off`}{p.min > 0 && `, orders from ${money(p.min)}`}<br />Used {plural(p.uses, 'time')}{p.maxUses && ` of ${p.maxUses}`}{p.expiresAt && `, until ${dayTime(p.expiresAt)}`}</p><div className="actions"><button type="button" className="btn small ghost" onClick={() => act(p.code, () => api.savePromo({ ...p, active: !p.active }))}>{p.active ? 'Turn off' : 'Turn on'}</button><button type="button" className="btn small ghost" onClick={() => act(p.code, () => api.removePromo(p.code))}>Delete</button></div></li>)}</ul>
    </div>
  )
}
