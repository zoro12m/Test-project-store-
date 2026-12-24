'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, ViewTransition } from 'react'
import { Icon, WhatsApp } from '@/components/Icon'
import { openDialog } from '@/components/Shell'
import { Card, Pic, Qty, RequestForm, SaveButton } from '@/components/ui'
import { variantLabel } from '@/lib/catalog'
import { flyToCart, pixel, shop, useShop } from '@/lib/client'
import { day, money, plural, waLink } from '@/lib/format'
import type { Product, Review, Settings, Variant } from '@/lib/types'

const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <svg key={i} viewBox="0 0 24 24" className={i <= Math.round(n) ? 'on' : ''}><path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3-5.600 3 1.200-6.200L3 9.500l6.300-.8L12 3Z" /></svg>)}</span>

export function ProductView({ p, related, reviews, settings, color }: { p: Product; related: Product[]; reviews: Review[]; settings: Settings; color?: string }) {
  const router = useRouter()
  const { device, compare } = useShop()
  const colors = [...new Map(p.variants.filter((v) => v.color).map((v) => [v.color, v])).values()]
  const options = [...new Set(p.variants.map((v) => v.option).filter(Boolean))]
  const start = p.variants.find((v) => v.color === color && v.stock > 0) ?? p.variants.find((v) => v.color === color) ?? p.variants.find((v) => v.stock > 0) ?? p.variants[0]
  const [pick, setPick] = useState<Variant>(start)
  const [touched, setTouched] = useState(false)
  // A case page opens on the shopper's own iPhone once we know it.
  const mine = !touched && options.includes(device) ? p.variants.find((v) => v.option === device && v.color === pick.color) ?? p.variants.find((v) => v.option === device) : undefined
  const now = mine ?? pick
  const [qty, setQty] = useState(1)
  const [shot, setShot] = useState(0)
  const [added, setAdded] = useState(false)
  const art = useRef<HTMLDivElement>(null)
  const n = Math.min(qty, Math.max(1, Math.min(20, now.stock)))
  const choose = (c: string, o: string) => {
    const v = p.variants.find((x) => x.color === c && x.option === o) ?? (c !== now.color ? p.variants.find((x) => x.color === c && x.stock > 0) ?? p.variants.find((x) => x.color === c) : p.variants.find((x) => x.option === o))
    if (v) { setTouched(true); setPick(v); setShot(0) }
  }
  useEffect(() => { pixel('ViewContent', { content_ids: [p.id], content_type: 'product', content_name: p.name }) }, [p.id, p.name])

  const { store } = settings
  const label = variantLabel(now)
  const full = label ? `${p.name}, ${label}` : p.name
  const can = p.mode === 'stock' && now.stock > 0
  const photos = [...p.images.filter((i) => i.color === now.color), ...p.images.filter((i) => i.color !== now.color)]
  const add = () => { shop.add(p, now, n); flyToCart(art.current); setAdded(true); setTimeout(() => setAdded(false), 1600) }
  const buy = () => { shop.add(p, now, n); router.push('/checkout') }
  const price = <div className="pp-price"><b key={now.price}>{p.mode === 'ask' ? 'Ask for the price' : money(now.price)}</b>{p.mode !== 'ask' && now.compareAt && now.compareAt > now.price ? <><s>{money(now.compareAt)}</s><span className="chip">Save {money(now.compareAt - now.price)}</span></> : null}</div>

  return (
    <div className="pp">
      <nav className="crumbs" aria-label="You are here"><Link href="/shop">Shop</Link><Link href={`/shop?cat=${p.category}`}>{settings.categories.find((c) => c.slug === p.category)?.name ?? p.category}</Link></nav>
      <div className="pp-top">
        <div className="pp-pic">
          <div className="pp-stage">
            <div className="pp-disc" /><span className="pp-ring" key={now.color} style={{ borderColor: now.hex }} />
            <svg className="arcs" viewBox="0 0 600 600" aria-hidden="true"><path pathLength="1" d="M90 540C40 320 190 90 420 40" /><path pathLength="1" d="M130 540C330 550 520 430 580 250" /></svg>
            <ViewTransition name={`pic-${p.id}`} share="morph" default="none"><div className="pp-art" ref={art} key={now.color + shot}>{photos[shot] ? <img className="pic photo" src={photos[shot].url} alt={full} /> : <Pic p={p} hex={now.hex} title={`Drawing of ${full}`} />}</div></ViewTransition>
          </div>
          {photos.length > 1 && <div className="shots">{photos.map((i, k) => <button key={i.url + k} type="button" aria-label={`Photo ${k + 1}`} aria-pressed={k === shot} onClick={() => setShot(k)}><img src={i.url} alt="" loading="lazy" /></button>)}</div>}
        </div>
        <div className="pp-buy">
          <div className="pp-title"><h1>{p.name}</h1><SaveButton p={p} /></div>
          {reviews.length > 0 && <a className="pp-rate" href="#reviews"><Stars n={p.rating.avg} /> {p.rating.avg} from {plural(p.rating.count, 'buyer')}</a>}
          <p className="pp-desc">{p.description}</p>
          {price}
          {p.mode !== 'stock' ? null : now.stock === 0 ? <p className="stock out">Sold out{label ? ` in ${label}` : ''}</p> : now.stock <= 3 ? <p className="stock low">Only {now.stock} left</p> : <p className="stock">In stock</p>}
          {colors.length > 0 && <fieldset><legend>Colour: <b>{now.color}</b></legend><div className="swatches">{colors.map((c) => <button key={c.color} type="button" aria-label={c.color} title={c.color} aria-pressed={c.color === now.color} onClick={() => choose(c.color, now.option)}><span style={{ background: c.hex }} /></button>)}</div></fieldset>}
          {options.length > 0 && (options.length > 8
            ? <div className="field"><label htmlFor="opt">{p.optionLabel}</label><div className="select"><select id="opt" value={now.option} onChange={(e) => choose(now.color, e.target.value)}>{options.map((o) => { const v = p.variants.find((x) => x.option === o && x.color === now.color); return <option key={o} value={o}>{o}{v && v.stock > 0 ? '' : ' (sold out)'}</option> })}</select><Icon n="down" /></div></div>
            : <fieldset><legend>{p.optionLabel}</legend><div className="opts">{options.map((o) => { const v = p.variants.find((x) => x.option === o && x.color === now.color); return <button key={o} type="button" aria-pressed={o === now.option} className={p.mode === 'stock' && !v?.stock ? 'gone' : ''} onClick={() => choose(now.color, o)}>{o}{p.mode === 'stock' && !v?.stock && <span className="sr"> sold out in this colour</span>}</button> })}</div></fieldset>)}
          {can && <div className="pp-go"><Qty name={p.name} value={n} max={Math.min(20, now.stock)} onChange={(q) => setQty(Math.max(1, q))} /><button type="button" className={'btn wide' + (added ? ' did' : '')} onClick={add}>{added ? <><Icon n="check" />Added</> : 'Add to cart'}</button><button type="button" className="btn lime wide" onClick={buy}>Buy now</button></div>}
          {p.mode === 'stock' && !can && <div className="box"><h2>Tell me when it is back</h2><RequestForm compact kind="restock" button="Tell me" done="Saved. We will message you when it is back." data={{ product: full, slug: p.slug }} /></div>}
          {p.mode === 'preorder' && <div className="box"><h2>Reserve one</h2><p>You pay nothing now. We contact you when it arrives.</p><RequestForm compact kind="preorder" button="Reserve" done="Reserved. We will contact you when it arrives." data={{ product: full, slug: p.slug }} /></div>}
          {p.mode === 'ask' && <div className="box"><h2>Get today’s price</h2><RequestForm compact kind="price" button="Ask for the price" done="Sent. We will reply with the price." data={{ product: full, slug: p.slug }} /></div>}
          <div className="pp-more">
            {store.whatsapp && <a className="link" href={waLink(store.whatsapp, `Hello iPhone World, I have a question about ${full}.`)}><WhatsApp />Ask about this on WhatsApp</a>}
            {p.category === 'iphones' && <button type="button" className="link" aria-pressed={compare.includes(p.id)} onClick={() => { shop.compare(p.id); if (!compare.includes(p.id)) router.push('/compare') }}><Icon n="compare" size={20} />{compare.includes(p.id) ? 'Remove from compare' : 'Compare'}</button>}
          </div>
        </div>
      </div>
      <div className="pp-facts">
        <section><h2>Details</h2><dl>
          <div><dt>Condition</dt><dd>{p.condition === 'new' ? 'New' : `Pre-owned${p.battery ? `, battery health ${p.battery}%` : ''}`}</dd></div>
          {p.warrantyMonths > 0 && <div><dt>Warranty</dt><dd>{plural(p.warrantyMonths, 'month')} from this shop</dd></div>}
          {p.brand && <div><dt>Brand</dt><dd>{p.brand}</dd></div>}
          {p.specs.map((s) => <div key={s.k}><dt>{s.k}</dt><dd>{s.v}</dd></div>)}
        </dl></section>
        {p.fits.length > 0 && <section><h2>Fits</h2><ul className="pills">{p.fits.map((d) => <li key={d} className={d === device ? 'mine' : ''}>{d}{d === device && <span>, yours</span>}</li>)}</ul></section>}
        <section><h2>Delivery</h2><dl>{settings.zones.map((z) => <div key={z.id}><dt>{z.name}</dt><dd>{z.fee == null ? 'Fee agreed with you' : z.fee === 0 ? 'Free' : money(z.fee)}{z.eta && `, ${z.eta.toLowerCase()}`}</dd></div>)}</dl>{settings.freeOver > 0 && <p>Free delivery from {money(settings.freeOver)}.</p>}</section>
      </div>
      <section className="reviews" id="reviews"><h2>Reviews</h2>{reviews.length ? <ul>{reviews.map((r) => <li key={r.id}><Stars n={r.rating} /><p>{r.body}</p><small>{r.name}, bought here, {day(r.createdAt)}</small></li>)}</ul> : <p className="muted">No reviews yet. Only people who received this item can write one.</p>}</section>
      {related.length > 0 && <section className="band flat"><h2>{p.category === 'iphones' ? 'Goes with it' : 'You may also want'}</h2><div className="grid four">{related.map((r) => <Card key={r.id} p={r} />)}</div></section>}
      {can && <div className="buybar"><div><b>{money(now.price)}</b><small>{label || p.name}</small></div><button type="button" className={'btn' + (added ? ' did' : '')} onClick={() => (added ? openDialog('cart') : add())}>{added ? 'See cart' : 'Add to cart'}</button></div>}
    </div>
  )
}
