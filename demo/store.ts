import { filterProducts, NEXT_STATUS, priceCart, publicProduct, variantLabel } from '@/lib/catalog'
import { normalizePhone, slugify } from '@/lib/format'
import { sampleProducts, sampleSettings } from '@/lib/seed'
import type { Order, OrderStatus, Product, Promo, Result, Review, Settings, ShopRequest, User } from '@/lib/types'
import type { ProductInput } from '@/actions/admin'

// Stands in for src/actions and the database in the preview. The rules that matter (prices, stock, codes)
// come from the same src/lib/catalog the real shop uses.
type Data = { products: Product[]; settings: Settings; orders: Order[]; requests: ShopRequest[]; reviews: Review[]; promos: Promo[]; users: User[]; mine: Record<string, string>; next: number }
export const OWNER = { email: 'owner@example.com', password: 'sample-owner' }
const KEY = 'iphone-world-preview-1'
const uid = () => crypto.randomUUID()
const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString()

function start(): Data {
  const products = structuredClone(sampleProducts)
  const settings = structuredClone(sampleSettings)
  const people = ['Sample customer A', 'Sample customer B', 'Sample customer C', 'Sample customer D', 'Sample customer E']
  const when = [2, 5, 20, 27, 31, 49, 55, 70, 74, 79, 98, 121, 124, 147, 171, 220, 290, 365, 440, 500, 610]
  const orders = when.map((h, i): Order => {
    const picks = [products[(i * 7 + 3) % products.length], products[(i * 5 + 11) % products.length]].filter((p) => p.mode === 'stock').slice(0, 1 + (i % 2))
    const items = (picks.length ? picks : [products[0]]).map((p, k) => { const v = p.variants[k]?.stock ? p.variants[k] : p.variants.find((x) => x.stock > 0) ?? p.variants[0]; return { productId: p.id, variantId: v.id, slug: p.slug, name: p.name, label: variantLabel(v), art: p.art, hex: v.hex, image: null, qty: 1, unit: v.price } })
    const subtotal = items.reduce((s, x) => s + x.unit, 0)
    const zone = settings.zones[1 + (i % 5)]
    const delivery = subtotal >= settings.freeOver ? 0 : zone.fee
    const status: OrderStatus = i < 2 ? 'new' : i === 2 ? 'confirmed' : i === 3 ? 'out' : i === 9 ? 'cancelled' : 'delivered'
    const path = (status === 'cancelled' ? ['new', 'cancelled'] : ['new', 'confirmed', 'out', 'delivered'].slice(0, ['new', 'confirmed', 'out', 'delivered'].indexOf(status) + 1)) as OrderStatus[]
    return { id: uid(), number: 'IW-' + (1021 - i), key: uid(), status, history: path.map((s, k) => ({ status: s, at: ago(Math.max(0.1, h - k * 6)) })), name: people[i % 5], phone: '+9617000000' + (i % 5), zone: zone.name, address: 'Sample address', notes: '', payment: 'cod', paid: status === 'delivered', subtotal, discount: 0, delivery, total: subtotal + (delivery ?? 0), promo: null, items, createdAt: ago(h) }
  })
  return {
    products, settings, orders, reviews: [], mine: {}, next: 1022,
    promos: [{ code: 'WELCOME10', kind: 'percent', value: 10, min: 2000, expiresAt: null, maxUses: null, uses: 0, active: true }],
    requests: [{ id: uid(), kind: 'repair', status: 'new', name: 'Sample customer B', phone: '+96170000001', data: { problem: 'Cracked screen', model: 'iPhone 16 Pro' }, createdAt: ago(3) }, { id: uid(), kind: 'tradein', status: 'new', name: 'Sample customer D', phone: '+96170000003', data: { model: 'iPhone 14 Pro', storage: '256GB', battery: '86', shape: 'Light wear', wants: 'iPhone 18 Pro' }, createdAt: ago(9) }],
    users: [{ id: 'owner', email: OWNER.email, name: 'Owner', phone: '', role: 'owner' }],
  }
}
function read(): Data { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* start fresh */ } return start() }
export const data = read()
export let me: User | null = null
// Typed passwords stay in memory only, so nothing private is left in the browser.
const secret = new Map([[OWNER.email, OWNER.password]])
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { /* full or private: lasts until reload */ } }

class No extends Error {}
const wait = () => new Promise((ok) => setTimeout(ok, 220))
async function run<T extends object>(fn: () => T): Promise<Result<T>> {
  await wait()
  try { const r = fn(); keep(); return { ok: true, ...structuredClone(r) } } catch (e) { if (e instanceof No) return { ok: false, error: e.message }; throw e }
}
const find = <T extends { id: string }>(a: T[], id: string) => { const x = a.find((y) => y.id === id); if (!x) throw new No('This was removed. Reload the page.'); return x }
const phoneOf = (s: string) => { const p = normalizePhone(s); if (!p) throw new No('Enter a phone number we can reach, such as 71 123 456.'); return p }
const variant = (id: string) => { for (const p of data.products) { const v = p.variants.find((x) => x.id === id); if (v) return { p, v } } return null }
const promoOf = (c?: string) => data.promos.find((p) => p.code === c?.trim().toUpperCase()) ?? null

type Items = { variantId: string; qty: number }[]
export const quote = (i: { items: Items; zoneId?: string; promoCode?: string }) => run(() => ({ quote: priceCart(i.items, data.products, data.settings, { zoneId: i.zoneId, promo: promoOf(i.promoCode), promoCode: i.promoCode }) }))
export const placeOrder = (i: { idempotency: string; items: Items; name: string; phone: string; zoneId: string; address: string; notes: string; payment: 'cod' | 'whish'; promoCode?: string; expectedTotal: number }) => run(() => {
  const old = data.orders.find((o) => o.id === data.mine[i.idempotency])
  if (old) return { number: old.number, key: old.key }
  const phone = phoneOf(i.phone)
  const q = priceCart(i.items, data.products, data.settings, { zoneId: i.zoneId, promo: promoOf(i.promoCode), promoCode: i.promoCode })
  if (q.problems[0] || q.promoError) throw new No(q.problems[0] ?? q.promoError!)
  if (q.total !== i.expectedTotal) throw new No('A price changed while you were ordering. Check the new total, then place the order again.')
  const items = i.items.map(({ variantId, qty }) => { const { p, v } = variant(variantId)!; v.stock -= qty; p.sold += qty; return { productId: p.id, variantId, slug: p.slug, name: p.name, label: variantLabel(v), art: p.art, hex: v.hex, image: (p.images.find((x) => x.color === v.color) ?? p.images[0])?.url ?? null, qty, unit: v.price } })
  const at = new Date().toISOString()
  const o: Order = { id: uid(), number: 'IW-' + data.next++, key: uid(), status: 'new', history: [{ status: 'new', at }], name: i.name, phone, zone: data.settings.zones.find((z) => z.id === i.zoneId)!.name, address: i.address, notes: i.notes, payment: i.payment, paid: false, subtotal: q.subtotal, discount: q.discount, delivery: q.delivery, total: q.total, promo: q.promo, items, createdAt: at }
  data.orders.unshift(o); data.mine[i.idempotency] = o.id
  if (me) data.mine['user ' + o.id] = me.id
  const pr = promoOf(q.promo ?? undefined); if (pr) pr.uses++
  return { number: o.number, key: o.key }
})
export const trackOrder = (i: { number: string; phone: string }) => run(() => { const p = phoneOf(i.phone); const order = data.orders.find((o) => o.number === 'IW-' + i.number.replace(/\D/g, '') && o.phone === p); if (!order) throw new No('No order matches that number and phone. Both are on your receipt.'); return { order } })
export const sendRequest = (i: { kind: string; name: string; phone: string; data: Record<string, string> }) => run(() => { data.requests.unshift({ id: uid(), kind: i.kind as ShopRequest['kind'], status: 'new', name: i.name, phone: phoneOf(i.phone), data: i.data, createdAt: new Date().toISOString() }); return {} })
export const sendReview = (i: { number: string; key: string; productId: string; rating: number; body: string }) => run(() => {
  const o = data.orders.find((x) => x.key === i.key)
  if (o?.status !== 'delivered') throw new No('You can review an item once it has been delivered.')
  const id = `${o.id} ${i.productId}`
  if (data.reviews.some((r) => r.id === id)) throw new No('You already reviewed this item.')
  data.reviews.unshift({ id, productId: i.productId, productName: find(data.products, i.productId).name, name: o.name.split(' ')[0], rating: i.rating, body: i.body, status: 'pending', createdAt: new Date().toISOString() })
  return {}
})
export const searchProducts = async (t: string) => (t.trim().length < 2 ? [] : filterProducts(data.products, { q: t }).items.slice(0, 6).map(publicProduct))
export const productsByIds = async (ids: string[]) => ids.flatMap((id) => data.products.find((p) => p.id === id && p.published) ?? []).map(publicProduct)
export const signIn = (i: { email: string; password: string }) => run(() => { const u = data.users.find((x) => x.email === i.email.trim().toLowerCase()); if (!u || secret.get(u.email) !== i.password) throw new No('That email and password do not match. Try again.'); me = u; return { staff: u.role !== 'customer' } })
export const signUp = (i: { name: string; email: string; phone: string; password: string }) => run(() => { const email = i.email.trim().toLowerCase(); if (data.users.some((u) => u.email === email)) throw new No('An account already uses this email. Sign in instead.'); me = { id: uid(), email, name: i.name, phone: phoneOf(i.phone), role: 'customer' }; data.users.push(me); secret.set(email, i.password); return { staff: false } })
export const signOut = async () => { me = null }
export const enterAsOwner = () => { me = data.users[0] }

export const saveProduct = (i: ProductInput) => run(() => {
  const keys = i.variants.map((v) => `${v.color}|${v.option}`.toLowerCase())
  if (new Set(keys).size < keys.length) throw new No('Two rows have the same colour and option. Change or remove one.')
  const old = data.products.find((p) => p.id === i.id)
  const base = slugify(i.name) || 'product'
  let slug = old?.slug ?? base
  for (let n = 2; !old && data.products.some((p) => p.slug === slug); n++) slug = `${base}-${n}`
  const p: Product = { ...i, id: old?.id ?? uid(), slug, sold: old?.sold ?? 0, rating: { avg: 0, count: 0 }, createdAt: old?.createdAt ?? new Date().toISOString(), variants: i.variants.map(({ was: _was, ...v }) => ({ ...v, id: v.id.startsWith('new-') ? uid() : v.id })) }
  if (old) data.products[data.products.indexOf(old)] = p; else data.products.push(p)
  return { id: p.id, slug }
})
export const removeProduct = (id: string) => run(() => { data.products = data.products.filter((p) => p.id !== id); return {} })
export const adjustStock = (id: string, by: number) => run(() => { const x = variant(id); if (!x) throw new No('This option was removed. Reload the page.'); x.v.stock = Math.max(0, x.v.stock + by); return { stock: x.v.stock } })
export const uploadPhoto = async (url: string): Promise<Result<{ url: string }>> => ({ ok: true, url })
export const setOrderStatus = (id: string, to: string) => run(() => {
  const o = find(data.orders, id)
  if (!NEXT_STATUS[o.status].includes(to)) throw new No('Someone already changed this order. Reload to see it.')
  o.status = to as OrderStatus; o.history.push({ status: o.status, at: new Date().toISOString() })
  if (to === 'delivered' && o.payment === 'cod') o.paid = true
  if (to === 'cancelled') { for (const i of o.items) { const x = variant(i.variantId); if (x) { x.v.stock += i.qty; x.p.sold = Math.max(0, x.p.sold - i.qty) } } const pr = promoOf(o.promo ?? undefined); if (pr) pr.uses = Math.max(0, pr.uses - 1) }
  return {}
})
export const setOrderPaid = (id: string, paid: boolean) => run(() => { find(data.orders, id).paid = paid; return {} })
export const setOrderDelivery = (id: string, fee: number) => run(() => { const o = find(data.orders, id); o.delivery = fee; o.total = o.subtotal - o.discount + fee; return {} })
export const setRequestStatus = (id: string, s: string) => run(() => { find(data.requests, id).status = s as ShopRequest['status']; return {} })
export const setReviewStatus = (id: string, s: string) => run(() => {
  const r = find(data.reviews, id); r.status = s as Review['status']
  const p = data.products.find((x) => x.id === r.productId); const on = data.reviews.filter((x) => x.productId === r.productId && x.status === 'approved')
  if (p) p.rating = { count: on.length, avg: on.length ? Math.round((on.reduce((t, x) => t + x.rating, 0) / on.length) * 10) / 10 : 0 }
  return {}
})
export const savePromo = (p: Promo) => run(() => { const code = p.code.trim().toUpperCase(); const old = data.promos.find((x) => x.code === code); if (old) Object.assign(old, p, { code, uses: old.uses }); else data.promos.push({ ...p, code }); return {} })
export const removePromo = (code: string) => run(() => { data.promos = data.promos.filter((p) => p.code !== code); return {} })
export const saveSettings = (s: Settings) => run(() => { if (!s.payments.cod && !s.payments.whish) throw new No('Keep at least one way to pay.'); data.settings = structuredClone(s); return {} })
export const addStaff = (i: { name: string; email: string; password: string }) => run(() => { const email = i.email.trim().toLowerCase(); if (data.users.some((u) => u.email === email)) throw new No('An account already uses this email. Use another one for staff.'); data.users.push({ id: uid(), email, name: i.name, phone: '', role: 'staff' }); secret.set(email, i.password); return {} })
export const removeStaff = (id: string) => run(() => { data.users = data.users.filter((u) => u.id !== id); return {} })
