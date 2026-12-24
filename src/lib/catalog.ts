import type { Product, Promo, Quote, Settings, Variant } from './types'

export type Filters = {
  q?: string; cat?: string; device?: string; brand?: string; cond?: string
  min?: number; max?: number; stock?: boolean; deal?: boolean
  sort?: 'new' | 'popular' | 'low' | 'high' | 'saving'
  page?: number
}
export const PAGE_SIZE = 24

export const fromPrice = (p: Product) => (p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : 0)
export const inStock = (p: Product) => p.mode === 'stock' && p.variants.some((v) => v.stock > 0)
export const variantLabel = (v: Pick<Variant, 'color' | 'option'>) => [v.color, v.option].filter(Boolean).join(', ')

/** Biggest real saving across the variants, as a whole percent. */
export function saving(p: Product) {
  let best = 0
  for (const v of p.variants) if (v.compareAt && v.compareAt > v.price) best = Math.max(best, Math.floor(((v.compareAt - v.price) * 100) / v.compareAt))
  return p.mode === 'ask' ? 0 : best
}

export const fitsDevice = (p: Product, device: string) => p.category !== 'iphones' && (p.fits.length === 0 || p.fits.includes(device))

/** Removes what only staff may see. Everything sent to a customer passes through here. */
export function publicProduct(p: Product): Product {
  return {
    ...p,
    variants: p.variants.map(({ cost: _cost, ...v }) => (p.mode === 'ask' ? { ...v, price: 0, compareAt: null } : v)),
  }
}

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)

function within1(a: string, b: string) {
  if (a === b) return true
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const rest = (x: string, n: number) => x.slice(i + n)
  return rest(a, 1) === rest(b, 1) || rest(a, 1) === rest(b, 0) || rest(a, 0) === rest(b, 1)
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a, 2) === rest(b, 2))
}

/** 0 means no match. Every word typed must match; names count for more than other fields. */
export function searchScore(p: Product, q: string) {
  const want = words(q)
  if (!want.length) return 1
  const name = words(p.name)
  const other = words([p.brand, p.category, p.optionLabel, p.condition === 'used' ? 'used pre-owned' : '', ...p.fits, ...p.variants.flatMap((v) => [v.color, v.option])].join(' '))
  let score = 0
  for (const w of want) {
    if (name.includes(w)) score += 6
    else if (name.some((n) => n.startsWith(w))) score += 4
    else if (other.includes(w)) score += 2
    else if (other.some((n) => n.startsWith(w))) score += 1
    else if (w.length >= 5 && !/\d/.test(w) && [...name, ...other].some((n) => within1(n, w))) score += 1
    else return 0
  }
  return score
}

export function filterProducts(all: Product[], f: Filters) {
  const scored = all
    .filter((p) => p.published)
    .filter((p) => !f.cat || p.category === f.cat)
    .filter((p) => !f.device || (f.cat === 'iphones' ? true : fitsDevice(p, f.device)))
    .filter((p) => !f.brand || p.brand === f.brand)
    .filter((p) => !f.cond || p.condition === f.cond)
    .filter((p) => !f.stock || inStock(p))
    .filter((p) => !f.deal || saving(p) > 0)
    .filter((p) => (f.min == null && f.max == null) || (p.mode !== 'ask' && p.variants.some((v) => v.price >= (f.min ?? 0) && v.price <= (f.max ?? Infinity))))
    .map((p) => ({ p, s: searchScore(p, f.q ?? '') }))
    .filter((x) => x.s > 0)

  // A hidden price sorts last whichever way prices run.
  const price = (p: Product, dir: 1 | -1) => (p.mode === 'ask' ? Infinity : dir * fromPrice(p))
  const by: Record<string, (a: Product, b: Product) => number> = {
    popular: (a, b) => b.sold - a.sold,
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    low: (a, b) => price(a, 1) - price(b, 1),
    high: (a, b) => price(a, -1) - price(b, -1),
    saving: (a, b) => saving(b) - saving(a),
  }
  const cmp = by[f.sort ?? (f.deal ? 'saving' : 'popular')] ?? by.popular
  scored.sort((a, b) => (f.q && !f.sort ? b.s - a.s : 0) || Number(!inStock(a.p)) - Number(!inStock(b.p)) || cmp(a.p, b.p) || 0)

  const total = scored.length
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(Math.max(1, f.page ?? 1), pages)
  return { items: scored.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((x) => x.p), total, page, pages }
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v)?.slice(0, 100) || undefined }
  const num = (k: string) => { const n = Number(one(k)); return one(k) && Number.isFinite(n) && n >= 0 ? n : undefined }
  const dollars = (k: string) => { const n = num(k); return n == null ? undefined : Math.round(n * 100) }
  const sort = one('sort')
  return {
    q: one('q'), cat: one('cat'), device: one('device'), brand: one('brand'), cond: one('cond'),
    min: dollars('min'), max: dollars('max'), stock: one('stock') === '1', deal: one('deal') === '1',
    sort: ['new', 'popular', 'low', 'high', 'saving'].includes(sort ?? '') ? (sort as Filters['sort']) : undefined,
    page: num('page'),
  }
}

export function related(all: Product[], p: Product, n = 4) {
  const pool = all.filter((x) => x.published && x.id !== p.id && inStock(x))
  const model = p.category === 'iphones' ? p.name : null
  const rank = (x: Product) =>
    (model ? Number(x.fits.includes(model)) * 4 + Number(x.category !== 'iphones') : Number(x.category === p.category) * 2 + Number(x.fits.some((d) => p.fits.includes(d)))) + Math.min(x.sold, 99) / 100
  return pool.sort((a, b) => rank(b) - rank(a)).slice(0, n)
}

/** The one place totals are worked out. The browser only ever displays what this returns. */
export function priceCart(
  wanted: { variantId: string; qty: number }[], products: Product[], settings: Settings,
  opts: { zoneId?: string; promo?: Promo | null; promoCode?: string; now?: number },
): Quote {
  const problems: string[] = []
  const lines: Quote['lines'] = []
  for (const w of wanted) {
    const p = products.find((x) => x.variants.some((v) => v.id === w.variantId))
    const v = p?.variants.find((x) => x.id === w.variantId)
    if (!p || !v || !p.published || p.mode !== 'stock') { problems.push('One item is no longer sold. Remove it to continue.'); continue }
    const label = variantLabel(v)
    if (v.stock < w.qty) {
      const what = label ? `${p.name} (${label})` : p.name
      problems.push(v.stock === 0 ? `${what} just sold out. Remove it to continue.` : `Only ${v.stock} left of ${what}. Lower the quantity to continue.`)
    }
    lines.push({ variantId: v.id, qty: w.qty, unit: v.price, available: v.stock, name: p.name, label })
  }
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0)

  let discount = 0
  let promoError: string | null = null
  const promo = opts.promo
  if (opts.promoCode) {
    if (!promo || !promo.active) promoError = 'This code does not exist. Check the spelling.'
    else if (promo.expiresAt && Date.parse(promo.expiresAt) < (opts.now ?? Date.now())) promoError = 'This code has expired.'
    else if (promo.maxUses != null && promo.uses >= promo.maxUses) promoError = 'This code has been used up.'
    else if (subtotal < promo.min) promoError = `This code needs an order of at least $${promo.min / 100}.`
    else discount = Math.min(subtotal, promo.kind === 'percent' ? Math.round((subtotal * promo.value) / 100) : promo.value)
  }

  const zone = settings.zones.find((z) => z.id === opts.zoneId)
  const free = settings.freeOver > 0 && subtotal - discount >= settings.freeOver
  const delivery = zone ? (free && zone.fee != null ? 0 : zone.fee) : null
  return {
    lines, subtotal, discount, delivery, total: subtotal - discount + (delivery ?? 0),
    promo: opts.promoCode && !promoError ? promo!.code : null, promoError, problems,
  }
}

/** Which statuses staff can move an order to. Delivered and cancelled are final. */
export const NEXT_STATUS: Record<string, string[]> = {
  new: ['confirmed', 'cancelled'], confirmed: ['out', 'cancelled'], out: ['delivered', 'cancelled'], delivered: [], cancelled: [],
}
