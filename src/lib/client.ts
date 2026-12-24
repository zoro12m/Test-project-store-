'use client'
import { useSyncExternalStore } from 'react'
import { publicProduct, variantLabel } from './catalog'
import type { CartLine, Product, Variant } from './types'

/** What this browser remembers: no account needed. */
type State = { cart: CartLine[]; saved: string[]; compare: string[]; device: string; orders: { number: string; key: string }[] }
const EMPTY: State = { cart: [], saved: [], compare: [], device: '', orders: [] }
const KEY = 'iphone-world'

let state: State | null = null
const subs = new Set<() => void>()

function read(): State {
  if (state) return state
  try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { state = EMPTY }
  return state!
}
function write(next: Partial<State>) {
  state = { ...read(), ...next }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* private mode: keep it for this visit */ }
  subs.forEach((f) => f())
}
function subscribe(f: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { state = null; f() } }
  subs.add(f)
  addEventListener('storage', other)
  return () => { subs.delete(f); removeEventListener('storage', other) }
}
export const useShop = () => useSyncExternalStore(subscribe, read, () => EMPTY)
const noop = () => () => {}
/** False on the server and during the first paint, so remembered things do not cause a mismatch. */
export const useReady = () => useSyncExternalStore(noop, () => true, () => false)

export const photoFor = (p: Product, color?: string) => (p.images.find((i) => i.color && i.color === color) ?? p.images[0])?.url ?? null

export const shop = {
  add(p: Product, v: Variant, qty = 1) {
    const cart = read().cart
    const had = cart.find((l) => l.variantId === v.id)
    const max = Math.min(20, v.stock)
    const safe = publicProduct(p)
    const line: CartLine = { variantId: v.id, productId: safe.id, slug: safe.slug, name: safe.name, label: variantLabel(v), art: safe.art, hex: v.hex, image: photoFor(safe, v.color), price: v.price, max, qty: Math.min(max, (had?.qty ?? 0) + qty) }
    write({ cart: had ? cart.map((l) => (l === had ? line : l)) : [...cart, line] })
    pixel('AddToCart', { value: (v.price * qty) / 100, currency: 'USD', content_ids: [p.id], content_type: 'product' })
  },
  qty(variantId: string, qty: number) {
    write({ cart: qty < 1 ? read().cart.filter((l) => l.variantId !== variantId) : read().cart.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(qty, l.max) } : l)) })
  },
  /** Bring remembered prices and stock back in line with the shop. */
  sync(lines: { variantId: string; unit: number; available: number }[]) {
    const cart = read().cart
    const next = cart.map((l) => { const s = lines.find((x) => x.variantId === l.variantId); return s ? { ...l, price: s.unit, max: Math.min(20, s.available) } : l })
    if (JSON.stringify(next) !== JSON.stringify(cart)) write({ cart: next })
  },
  clear: () => write({ cart: [] }),
  save(id: string) { const s = read().saved; write({ saved: s.includes(id) ? s.filter((x) => x !== id) : [...s, id] }) },
  compare(id: string) { const c = read().compare; write({ compare: c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-3) }) },
  device: (device: string) => write({ device }),
  order: (number: string, key: string) => write({ orders: [{ number, key }, ...read().orders.filter((o) => o.number !== number)].slice(0, 20) }),
}
export const cartCount = (c: CartLine[]) => c.reduce((n, l) => n + l.qty, 0)
export const cartTotal = (c: CartLine[]) => c.reduce((n, l) => n + l.qty * l.price, 0)

export function pixel(event: string, data?: object) {
  const f = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq
  f?.('track', event, data)
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The product leaves its place and drops into the cart button. */
export function flyToCart(from: Element | null) {
  const to = [...document.querySelectorAll('[data-cart]')].find((e) => e.getBoundingClientRect().width > 0)
  if (!from || !to || calm()) return
  const a = from.getBoundingClientRect()
  const b = to.getBoundingClientRect()
  const copy = from.cloneNode(true) as HTMLElement
  copy.setAttribute('aria-hidden', 'true')
  Object.assign(copy.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 90, pointerEvents: 'none', viewTransitionName: 'none' })
  document.body.append(copy)
  const dx = b.left + b.width / 2 - a.left - a.width / 2
  const dy = b.top + b.height / 2 - a.top - a.height / 2
  const s = Math.max(0.06, 26 / a.width)
  copy.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 70}px) scale(${0.62}) rotate(-9deg)`, opacity: 1, offset: 0.42 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(12deg)`, opacity: 0.85 },
    ],
    { duration: 720, easing: 'cubic-bezier(.5,-.05,.3,1)' },
  ).finished.finally(() => {
    copy.remove()
    to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.24)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' })
  })
}

/** Light and dark swap through a circle that opens from the button pressed. */
export function switchTheme(from: Element) {
  const root = document.documentElement
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
  const apply = () => { root.dataset.theme = next; try { localStorage.setItem('iphone-world-theme', next) } catch { /* not remembered */ } }
  const doc = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void> } }
  if (!doc.startViewTransition || calm()) return apply()
  const r = from.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  root.classList.add('wiping')
  const t = doc.startViewTransition(apply)
  t.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {})
  t.finished.finally(() => root.classList.remove('wiping'))
}

/** Rough look of each model, for drawings only. */
export function lookOf(device: string): { cam: string; color: string; art: string } {
  if (/Air/.test(device)) return { cam: 'air', color: '#bcd3e0', art: 'phone-air' }
  if (/1[78] Pro/.test(device)) return { cam: 'pro', color: /18/.test(device) ? '#6b2434' : '#d7743f', art: 'phone-pro' }
  if (/Pro/.test(device)) return { cam: 'trio', color: /1[56]/.test(device) ? '#b3aba1' : '#54657a', art: 'phone-trio' }
  if (/17/.test(device)) return { cam: 'dual', color: '#a3b08c', art: 'phone-dual' }
  if (/16/.test(device)) return { cam: 'dual', color: '#8894e0', art: 'phone-dual' }
  return { cam: 'dual', color: '#9db3cd', art: 'phone-dual' }
}
