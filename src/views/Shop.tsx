'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useTransition, ViewTransition } from 'react'
import { Icon } from '@/components/Icon'
import { Card } from '@/components/ui'
import { shop, useReady, useShop } from '@/lib/client'
import type { Filters } from '@/lib/catalog'
import { plural } from '@/lib/format'
import type { Product, Settings } from '@/lib/types'

type Props = { items: Product[]; total: number; page: number; pages: number; filters: Filters; brands: string[]; settings: Pick<Settings, 'categories' | 'devices'>; deals?: boolean }

export function ShopView({ items, total, page, pages, filters: f, brands, settings, deals }: Props) {
  const router = useRouter()
  const path = usePathname()
  const [busy, start] = useTransition()
  const { device } = useShop()
  const ready = useReady()
  const box = useRef<HTMLDialogElement>(null)
  const now: Record<string, string> = Object.fromEntries(Object.entries({
    q: f.q, cat: f.cat, device: f.device, brand: f.brand, cond: f.cond, sort: f.sort, stock: f.stock ? '1' : '', min: f.min != null ? String(f.min / 100) : '', max: f.max != null ? String(f.max / 100) : '',
  }).filter(([, v]) => v)) as Record<string, string>
  const url = (change: Record<string, string>) => {
    const next = { ...now, ...change }
    const s = new URLSearchParams(Object.entries(next).filter(([, v]) => v)).toString()
    return path + (s ? '?' + s : '')
  }
  const go = (change: Record<string, string>) => start(() => router.replace(url(change), { scroll: false }))
  useEffect(() => { if (f.device) shop.device(f.device) }, [f.device])

  const title = f.q ? `Results for “${f.q}”` : deals ? 'Deals' : settings.categories.find((c) => c.slug === f.cat)?.name ?? 'Shop'
  const active = (['device', 'brand', 'cond', 'stock', 'min', 'max', 'q'] as const).filter((k) => now[k])
  const chip: Record<string, string> = { device: `Fits ${f.device}`, brand: f.brand ?? '', cond: f.cond === 'used' ? 'Pre-owned' : 'New', stock: 'In stock', min: `From $${now.min}`, max: `Up to $${now.max}`, q: `“${f.q}”` }

  const controls = (
    <div className="filters">
      <div className="field"><label htmlFor="f-dev">Fits</label><div className="select"><select id="f-dev" value={f.device ?? ''} onChange={(e) => { shop.device(e.target.value); go({ device: e.target.value }) }}><option value="">Any iPhone</option>{settings.devices.map((d) => <option key={d}>{d}</option>)}</select><Icon n="down" size={18} /></div></div>
      {brands.length > 1 && <div className="field"><label htmlFor="f-brand">Brand</label><div className="select"><select id="f-brand" value={f.brand ?? ''} onChange={(e) => go({ brand: e.target.value })}><option value="">All brands</option>{brands.map((b) => <option key={b}>{b}</option>)}</select><Icon n="down" size={18} /></div></div>}
      <div className="field"><label htmlFor="f-cond">Condition</label><div className="select"><select id="f-cond" value={f.cond ?? ''} onChange={(e) => go({ cond: e.target.value })}><option value="">New and pre-owned</option><option value="new">New</option><option value="used">Pre-owned</option></select><Icon n="down" size={18} /></div></div>
      <form className="range" key={`${now.min}-${now.max}`} onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); go({ min: String(d.get('min')), max: String(d.get('max')) }) }}>
        <span>Price in $</span><div><input name="min" inputMode="numeric" pattern="\d*" placeholder="Min" aria-label="Lowest price" defaultValue={now.min} /><input name="max" inputMode="numeric" pattern="\d*" placeholder="Max" aria-label="Highest price" defaultValue={now.max} /><button className="btn small ghost">Set</button></div>
      </form>
      <label className="check"><input type="checkbox" checked={!!f.stock} onChange={(e) => go({ stock: e.target.checked ? '1' : '' })} />Only what is in stock</label>
    </div>
  )
  return (
    <div className="shop">
      <div className="shop-head"><h1>{title}</h1><p aria-live="polite">{plural(total, 'product')}</p></div>
      <nav className="cat-pills" aria-label="Categories"><Link href={url({ cat: '' })} aria-current={!f.cat ? 'page' : undefined}>All</Link>{settings.categories.map((c) => <Link key={c.slug} href={url({ cat: c.slug })} aria-current={f.cat === c.slug ? 'page' : undefined}>{c.name}</Link>)}</nav>
      {ready && device && !f.device && f.cat !== 'iphones' && <button type="button" className="hint" onClick={() => go({ device })}>Show only what fits my {device}</button>}
      <div className="shop-body">
        <aside aria-label="Filters">{controls}</aside>
        <div>
          <div className="shop-bar">
            <button type="button" className="btn small ghost only-s" onClick={() => box.current?.showModal()}><Icon n="filter" size={18} />Filters{active.length ? ` (${active.length})` : ''}</button>
            <div className="chips">{active.map((k) => <button key={k} type="button" onClick={() => go({ [k]: '' })} aria-label={`Remove filter: ${chip[k]}`}>{chip[k]}<Icon n="close" size={14} /></button>)}</div>
            <div className="select"><select aria-label="Sort by" value={f.sort ?? ''} onChange={(e) => go({ sort: e.target.value })}><option value="">{f.q ? 'Best match' : deals ? 'Biggest saving' : 'Most popular'}</option><option value="new">Newest</option><option value="low">Lowest price</option><option value="high">Highest price</option>{!deals && <option value="saving">Biggest saving</option>}</select><Icon n="down" size={18} /></div>
          </div>
          {items.length ? (
            <div className={'grid' + (busy ? ' busy' : '')}>{items.map((p) => <ViewTransition key={p.id} default="none" update="shuffle" enter="pop" exit="unpop"><div className="cell"><Card p={p} wrap={(pic) => <ViewTransition name={`pic-${p.id}`} share="morph" default="none">{pic}</ViewTransition>} /></div></ViewTransition>)}</div>
          ) : (
            <div className="empty wide"><p>{f.q ? 'Nothing matches that search with these filters.' : 'Nothing matches these filters.'}</p><Link className="btn" href={path}>Clear the filters</Link></div>
          )}
          {pages > 1 && <nav className="pages" aria-label="Pages">{Array.from({ length: pages }, (_, i) => <Link key={i} href={url({ page: String(i + 1) })} aria-current={page === i + 1 ? 'page' : undefined}>{i + 1}</Link>)}</nav>}
        </div>
      </div>
      <dialog className="panel side" ref={box} aria-label="Filters" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}><div className="panel-in"><header><h2>Filters</h2><form method="dialog"><button className="icon-btn" aria-label="Close"><Icon n="close" /></button></form></header>{controls}<form method="dialog"><button className="btn wide">Show {plural(total, 'product')}</button></form></div></dialog>
    </div>
  )
}
