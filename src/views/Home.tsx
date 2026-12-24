'use client'
import Link from 'next/link'
import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { Art, PhoneBack, PhoneFront } from '@/components/Art'
import { Icon } from '@/components/Icon'
import { openDialog } from '@/components/Shell'
import { Truck } from '@/components/Truck'
import { Card, Pic, Price, useScrub } from '@/components/ui'
import { fitsDevice, inStock, saving } from '@/lib/catalog'
import { flyToCart, lookOf, shop, useShop } from '@/lib/client'
import { money } from '@/lib/format'
import type { Product, Settings } from '@/lib/types'

const v = (o: Record<string, string | number>) => o as CSSProperties

function PhoneBox({ side, cam, color, cracked }: { side: 'front' | 'back'; cam?: string; color: string; cracked?: boolean }) {
  const id = `${side}${cam ?? ''}${cracked ? 'x' : ''}${color.slice(1)}`
  return (
    <svg viewBox="-2 -2 108 216" className={'face ' + side} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".38" stopColor="#fff" stopOpacity=".05" /><stop offset=".62" stopColor="#000" stopOpacity=".03" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
        <linearGradient id={`${id}h`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".12" stopColor="#fff" stopOpacity="0" /><stop offset=".85" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".32" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#3b403c" /><stop offset="1" stopColor="#121412" /></linearGradient>
        <radialGradient id={`${id}l`} cx=".35" cy=".3"><stop offset="0" stopColor="#7f93a8" /><stop offset=".3" stopColor="#2a3340" /><stop offset=".75" stopColor="#0b0d10" /><stop offset="1" stopColor="#000" /></radialGradient>
      </defs>
      {side === 'back' ? <PhoneBack id={id} color={color} cam={cam} /> : <PhoneFront id={id} color={color} cracked={cracked} />}
    </svg>
  )
}

function Hero({ products, devices }: { products: Product[]; devices: string[] }) {
  const { device } = useShop()
  const model = device || devices[0]
  const look = lookOf(model)
  const [turn, setTurn] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  // One item from each kind of accessory, so the ring shows the range and not five cases.
  const ring = useMemo(() => {
    const seen = new Set<string>()
    return products.filter((p) => fitsDevice(p, model) && inStock(p) && p.category !== 'watches').sort((a, b) => b.sold - a.sold).filter((p) => !seen.has(p.art) && seen.add(p.art)).slice(0, 6)
  }, [products, model])
  const fits = products.filter((p) => fitsDevice(p, model) && inStock(p)).length
  return (
    <section className="hero" onPointerMove={(e) => {
      if (e.pointerType !== 'mouse' || !stage.current) return
      stage.current.style.setProperty('--mx', ((e.clientX / innerWidth) * 2 - 1).toFixed(3))
      stage.current.style.setProperty('--my', ((e.clientY / innerHeight) * 2 - 1).toFixed(3))
    }}>
      <div className="hero-words">
        <h1>Everything that fits your iPhone</h1>
        <p>Cases, glass, chargers and new iPhones, delivered across Lebanon. Pay when it arrives.</p>
        <form className="picker" action="/shop" onSubmit={() => shop.device(model)}>
          <label htmlFor="hero-device">Your iPhone</label>
          <div className="select"><select id="hero-device" name="device" value={model} onChange={(e) => { shop.device(e.target.value); setTurn((t) => t + 1) }}>{devices.map((d) => <option key={d}>{d}</option>)}</select><Icon n="down" /></div>
          <Link className="btn lime" href={`/shop?device=${encodeURIComponent(model)}`} onClick={() => shop.device(model)}>See the {fits} that fit</Link>
        </form>
      </div>
      <div className="world" ref={stage} style={v({ '--turn': turn })}>
        <div className="globe" />
        <svg className="arcs" viewBox="0 0 600 600" aria-hidden="true"><ellipse pathLength="1" cx="300" cy="300" rx="286" ry="108" transform="rotate(-24 300 300)" /><path pathLength="1" d="M120 560C60 330 190 90 420 26" /><path pathLength="1" d="M150 520C330 540 520 430 588 260" /></svg>
        <div className="ring">
          {ring.map((p, i) => (
            <Link key={i} href={`/product/${p.slug}`} className="moon" aria-label={p.name} style={v({ '--at': `${(360 / ring.length) * i}deg` })}><span key={p.id}><Pic p={p} hex={p.variants.find((x) => x.stock > 0)?.hex} /></span></Link>
          ))}
        </div>
        <div className="hero-phone"><div className="flip"><PhoneBox side="back" cam={look.cam} color={look.color} /><PhoneBox side="front" color={look.color} /></div></div>
      </div>
    </section>
  )
}

function Kit({ products, devices }: { products: Product[]; devices: string[] }) {
  const { device } = useShop()
  const model = device || devices[0]
  const look = lookOf(model)
  const box = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const [added, setAdded] = useState(false)
  const ref = useScrub<HTMLElement>((p) => setStep(p < 0.3 ? 0 : p < 0.68 ? 1 : 2))
  const parts = (['glass', 'case', 'puck'] as const).flatMap((art) => {
    const p = products.find((x) => x.art === art && fitsDevice(x, model)) ?? (art === 'case' ? products.find((x) => x.category === 'cases' && fitsDevice(x, model)) : undefined)
    const open = p?.variants.filter((y) => y.stock > 0 && (!p.fits.length || y.option === model)) ?? []
    // The disc behind this scene is lime, so a lime case would vanish into it.
    const x = open.find((y) => y.hex.toLowerCase() !== '#b5d33d') ?? open[0]
    return p && x ? [{ p, x }] : []
  })
  if (parts.length < 2) return null
  const hex = parts.find((y) => y.p.category === 'cases')?.x.hex ?? '#b5d33d'
  const total = parts.reduce((s, y) => s + y.x.price, 0)
  const say = ['Glass goes on the screen first.', 'The case closes around the back.', 'The charger snaps to the ring.']
  return (
    <section className="kit" ref={ref} aria-labelledby="kit-h">
      <div className="kit-pin">
        <div className="kit-words">
          <h2 id="kit-h">Dress your {model} in one go</h2>
          <ol>{parts.map(({ p, x }, i) => <li key={p.id} className={i <= step ? 'on' : ''}><span className="tick"><Icon n="check" size={16} /></span><div><Link href={`/product/${p.slug}`}>{p.name}</Link><small>{say[['glass', 'case', 'puck'].indexOf(p.category === 'cases' ? 'case' : p.art)]}</small></div><b>{money(x.price)}</b></li>)}</ol>
          <button type="button" className="btn lime" onClick={() => { parts.forEach(({ p, x }) => shop.add(p, x)); flyToCart(box.current); setAdded(true); setTimeout(() => { setAdded(false); openDialog('cart') }, 900) }}>{added ? 'Added to cart' : `Add all ${parts.length} for ${money(total)}`}</button>
        </div>
        <div className="kit-stage"><div className="kit-disc" />
          <div className="kit-phone" ref={box}>
            <div className="kit-turn">
              <div className="kit-front"><PhoneBox side="front" color={look.color} /><div className="kit-glass" /></div>
              <div className="kit-back"><PhoneBox side="back" cam={look.cam} color={look.color} /><div className="kit-case" style={{ '--c': hex } as CSSProperties}><i /></div><div className="kit-puck"><Art kind="puck" /></div></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Lineup({ phones }: { phones: Product[] }) {
  return (
    <section className="band lineup" aria-labelledby="new-h">
      <div className="band-head"><h2 id="new-h">New iPhones, ready to deliver</h2><Link href="/compare" className="link">Compare them</Link></div>
      <div className="rail" tabIndex={0} role="group" aria-label="iPhones">{phones.map((p) => <PhoneTile key={p.id} p={p} />)}</div>
    </section>
  )
}
function PhoneTile({ p }: { p: Product }) {
  const colors = [...new Map(p.variants.filter((x) => x.color).map((x) => [x.color, x])).values()]
  const [c, setC] = useState(colors[0])
  return (
    <article className="phone-tile">
      <Link href={`/product/${p.slug}${c ? `?color=${encodeURIComponent(c.color)}` : ''}`}><div className="tile-disc" style={{ background: c?.hex }} /><div className="tile-art" key={c?.color}><Pic p={p} color={c?.color} hex={c?.hex} /></div><h3>{p.name}</h3></Link>
      <Price p={p} />
      <div className="dots big" role="group" aria-label={`${p.name} colours`}>{colors.map((x) => <button key={x.color} type="button" aria-pressed={x.color === c?.color} aria-label={x.color} title={x.color} style={{ background: x.hex }} onClick={() => setC(x)} />)}</div>
    </article>
  )
}

function Fix({ repairs }: { repairs: Settings['repairs'] }) {
  const [at, setAt] = useState(46)
  return (
    <section className="fix" aria-labelledby="fix-h">
      <div className="fix-pic" style={v({ '--at': `${at}%` })}>
        <div className="fix-disc" /><div className="fix-phones"><PhoneBox side="front" color="#54657a" /><div className="fix-new"><PhoneBox side="front" color="#54657a" cracked /></div><span className="fix-line" /></div>
        <input type="range" min="0" max="100" value={at} aria-label="Wipe between the broken and the repaired screen" onChange={(e) => setAt(+e.target.value)} />
      </div>
      <div className="fix-words"><h2 id="fix-h">Broken screen? We fix that here too</h2><p>Tell us the model and what happened. We send you the price before we touch the phone.</p>
        <ul className="pills">{repairs.slice(0, 5).map((r) => <li key={r.name}><Link href={`/repair?what=${encodeURIComponent(r.name)}`}>{r.name}</Link></li>)}</ul>
        <Link href="/repair" className="btn">Ask for a repair price</Link></div>
    </section>
  )
}

function Road() {
  const ref = useScrub<HTMLElement>()
  const steps = [['Order', 'Your name, phone and address. No account and no card.'], ['We confirm', 'We contact you on WhatsApp to agree the delivery.'], ['Pay at the door', 'Check the box, then pay in cash when it reaches you.']]
  return (
    <section className="road" ref={ref} aria-labelledby="road-h">
      <h2 id="road-h">How your order reaches you</h2>
      <div className="road-line"><div className="road-truck"><Truck /></div></div>
      <ol>{steps.map(([a, b], i) => <li key={a} style={v({ '--i': i })}><h3>{a}</h3><p>{b}</p></li>)}</ol>
    </section>
  )
}

export function HomeView({ products, settings }: { products: Product[]; settings: Settings }) {
  const { device } = useShop()
  const phones = products.filter((p) => p.category === 'iphones' && p.condition === 'new').sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 6)
  const deals = products.filter((p) => saving(p) > 0 && inStock(p)).sort((a, b) => saving(b) - saving(a)).slice(0, 4)
  const picks = products.filter((p) => p.category !== 'iphones' && inStock(p) && (!device || fitsDevice(p, device))).sort((a, b) => Number(b.featured) - Number(a.featured) || b.sold - a.sold).slice(0, 8)
  const count = (slug: string) => products.filter((p) => p.category === slug).length
  const cats = settings.categories.filter((c) => count(c.slug) > 0)
  const tint: Record<string, string> = { iphones: '#a9c3d1', cases: '#b5d33d', watches: '#2b2d2f', audio: '#f1f1ee', travel: '#2b2d2f' }
  return (
    <>
      <Hero products={products} devices={settings.devices} />
      {phones.length > 0 && <Lineup phones={phones} />}
      {cats.length > 0 && <section className="band cats" aria-labelledby="cat-h"><h2 id="cat-h">Shop by type</h2><div className="cat-grid">{cats.map((c, i) => <Link key={c.slug} href={`/shop?cat=${c.slug}`} className={`cat c${i}`}><span className="cat-disc" /><Art kind={c.art} color={tint[c.slug] ?? '#f1f1ee'} /><b>{c.name}</b></Link>)}</div></section>}
      <Kit products={products} devices={settings.devices} />
      {picks.length > 0 && <section className="band" aria-labelledby="best-h"><div className="band-head"><h2 id="best-h">{device ? `Popular for your ${device}` : 'What people buy most'}</h2><Link href="/shop?sort=popular" className="link">See all</Link></div><div className="grid four">{picks.map((p) => <Card key={p.id} p={p} />)}</div></section>}
      <Fix repairs={settings.repairs} />
      {deals.length > 0 && <section className="band" aria-labelledby="deal-h"><div className="band-head"><h2 id="deal-h">On sale now</h2><Link href="/deals" className="link">All deals</Link></div><div className="grid four">{deals.map((p) => <Card key={p.id} p={p} />)}</div></section>}
      <section className="swap" aria-labelledby="swap-h"><div className="swap-old"><Art kind="phone-trio" color="#54657a" /></div><div><h2 id="swap-h">Bring the old one, pay less for the new one</h2><p>Answer four questions about your phone and we reply with an offer.</p><Link href="/trade-in" className="btn">Value my phone</Link></div><div className="swap-new"><Art kind="phone-pro" color="#6b2434" /></div></section>
      <Road />
      <section className="band ask" aria-labelledby="faq-h"><h2 id="faq-h">Before you order</h2><div>{settings.faq.map((f) => <details key={f.q}><summary>{f.q}<Icon n="plus" /></summary><p>{f.a}</p></details>)}<p><Link className="link" href="/help">Warranty, returns and contact</Link></p></div></section>
    </>
  )
}
