'use client'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { sendRequest } from '@/actions/shop'
import { fromPrice, inStock, saving } from '@/lib/catalog'
import { flyToCart, photoFor, shop, useShop } from '@/lib/client'
import { money, plural } from '@/lib/format'
import type { Product, RequestKind } from '@/lib/types'
import { Art } from './Art'
import { Icon } from './Icon'

/** A photo when there is one, the drawing when there is not. */
export function Pic({ p, color, hex, className, title }: { p: Pick<Product, 'art' | 'images'>; color?: string; hex?: string; className?: string; title?: string }) {
  const url = photoFor(p as Product, color)
  // Shop photos are already shrunk to WebP before upload, so they are served as they are.
  return url ? <img src={url} alt={title ?? ''} className={'pic photo ' + (className ?? '')} loading="lazy" decoding="async" /> : <Art kind={p.art} color={hex} className={'pic ' + (className ?? '')} title={title} />
}

export function Price({ p, big }: { p: Product; big?: boolean }) {
  if (p.mode === 'ask') return <span className={big ? 'price big' : 'price'}>Ask for price</span>
  const low = fromPrice(p)
  const v = p.variants.find((x) => x.price === low)
  return (
    <span className={big ? 'price big' : 'price'}>
      {p.variants.some((x) => x.price !== low) && <small>From </small>}{money(low)}{v?.compareAt && v.compareAt > v.price ? <s><span className="sr">was </span>{money(v.compareAt)}</s> : null}
    </span>
  )
}

export function SaveButton({ p }: { p: Product }) {
  const on = useShop().saved.includes(p.id)
  return <button type="button" className={'icon-btn save' + (on ? ' on' : '')} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Save'} ${p.name}`} onClick={() => shop.save(p.id)}><Icon n="heart" /></button>
}

/** `wrap` lets the shop grid name the picture, so it can travel to the product page. */
export function Card({ p, wrap = (x) => x }: { p: Product; wrap?: (pic: ReactNode) => ReactNode }) {
  const colors = [...new Map(p.variants.filter((v) => v.color).map((v) => [v.color, v])).values()]
  const firstIn = p.variants.find((v) => v.stock > 0) ?? p.variants[0]
  const [pick, setPick] = useState(firstIn?.color ?? '')
  const pic = useRef<HTMLDivElement>(null)
  const now = p.variants.find((v) => v.color === pick) ?? firstIn
  const off = saving(p)
  const one = p.variants.length === 1 && p.mode === 'stock' && p.variants[0].stock > 0
  const href = `/product/${p.slug}${pick && colors.length > 1 ? `?color=${encodeURIComponent(pick)}` : ''}`
  return (
    <article className="card">
      <Link href={href} className="card-link">
        <div className="card-pic">
          {wrap(<div className="card-art" ref={pic} key={pick}><Pic p={p} color={pick} hex={now?.hex} /></div>)}
          {!inStock(p) && p.mode === 'stock' ? <span className="chip plain">Sold out</span> : p.mode === 'preorder' ? <span className="chip dark">Pre-order</span> : off ? <span className="chip">Save {off}%</span> : p.condition === 'used' ? <span className="chip plain">Pre-owned{p.battery ? `, battery ${p.battery}%` : ''}</span> : null}
        </div>
        <h3>{p.name}</h3>
        <Price p={p} />
      </Link>
      <div className="card-foot">
        {colors.length > 1 ? (
          <div className="dots" role="group" aria-label="Colours">
            {colors.slice(0, 5).map((v) => <button key={v.color} type="button" title={v.color} aria-label={v.color} aria-pressed={pick === v.color} style={{ background: v.hex }} onClick={() => setPick(v.color)} />)}
            {colors.length > 5 && <small>+{colors.length - 5}</small>}
          </div>
        ) : <small>{p.rating.count ? `${p.rating.avg} of 5, ${plural(p.rating.count, 'review')}` : ' '}</small>}
        {one && <button type="button" className="icon-btn add" aria-label={`Add ${p.name} to cart`} onClick={() => { shop.add(p, p.variants[0]); flyToCart(pic.current) }}><Icon n="plus" /></button>}
      </div>
      <SaveButton p={p} />
    </article>
  )
}

export function Qty({ value, max, onChange, name }: { value: number; max: number; onChange: (n: number) => void; name: string }) {
  return (
    <div className="qty">
      <button type="button" aria-label={`One less ${name}`} onClick={() => onChange(value - 1)}><Icon n="minus" size={18} /></button>
      <output key={value} aria-label={`Quantity of ${name}`}>{value}</output>
      <button type="button" aria-label={`One more ${name}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Icon n="plus" size={18} /></button>
    </div>
  )
}

type Base = { label: string; hint?: string }
export function Field({ label, hint, ...p }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} aria-describedby={hint ? id + 'h' : undefined} {...p} />{hint && <small id={id + 'h'}>{hint}</small>}</div>
}
export function Area({ label, hint, ...p }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label><textarea id={id} rows={3} aria-describedby={hint ? id + 'h' : undefined} {...p} />{hint && <small id={id + 'h'}>{hint}</small>}</div>
}
export function Select({ label, hint, children, ...p }: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label><div className="select"><select id={id} {...p}>{children}</select><Icon n="down" size={18} /></div>{hint && <small>{hint}</small>}</div>
}

/** The form is much taller than its thank-you, so without this a phone is left looking at the footer. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'center', behavior: 'smooth' })

/** Name, phone and whatever else a request needs. Used for repair, trade-in, pre-order, price and restock. */
export function RequestForm({ kind, button, done, data = {}, children, compact }: { kind: RequestKind; button: string; done: string; data?: Record<string, string>; children?: ReactNode; compact?: boolean }) {
  const [state, set] = useState<{ busy?: boolean; error?: string; sent?: boolean }>({})
  if (state.sent) return <p className="sent" role="status" ref={intoView}><span className="tick"><Icon n="check" /></span>{done}</p>
  return (
    <form className={compact ? 'form compact' : 'form'} onSubmit={async (e) => {
      e.preventDefault()
      const f = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]))
      const { name = '', phone = '', ...rest } = f
      set({ busy: true })
      const r = await sendRequest({ kind, name, phone, data: { ...data, ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v && v !== 'on')) } }).catch(() => ({ ok: false as const, error: 'No connection. Your details are still here, so try again.' }))
      set(r.ok ? { sent: true } : { error: r.error })
    }}>
      {children}
      <div className="two"><Field label="Your name" name="name" autoComplete="name" required minLength={2} /><Field label="Phone or WhatsApp" name="phone" type="tel" autoComplete="tel" placeholder="71 123 456" required /></div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={state.busy}>{state.busy ? 'Sending' : button}</button>
    </form>
  )
}

/** Writes 0 to 1 into --p as the element passes through a pinned scroll. */
export function useScrub<T extends HTMLElement>(onStep?: (p: number) => void) {
  const ref = useRef<T>(null)
  const cb = useRef(onStep)
  useEffect(() => { cb.current = onStep })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const run = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const room = r.height - innerHeight
      const p = room > 40 ? Math.min(1, Math.max(0, -r.top / room)) : Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (innerHeight * 0.6)))
      el.style.setProperty('--p', p.toFixed(4))
      cb.current?.(p)
    }
    const ask = () => { raf ||= requestAnimationFrame(run) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { addEventListener('scroll', ask, { passive: true }); ask() } else removeEventListener('scroll', ask) }, { rootMargin: '20%' })
    io.observe(el)
    addEventListener('resize', ask)
    run()
    return () => { io.disconnect(); removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf) }
  }, [])
  return ref
}
