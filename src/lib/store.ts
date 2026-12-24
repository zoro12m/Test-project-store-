import 'server-only'
import { randomBytes } from 'node:crypto'
import { priceCart, variantLabel } from './catalog'
import { db, q, type Query } from './db'
import { emptySettings } from './seed'
import type { Order, OrderStatus, Product, Promo, Review, Settings, ShopRequest, Variant } from './types'

const iso = (d: unknown) => (d instanceof Date ? d : new Date(d as string)).toISOString()

const toVariant = (r: any): Variant => ({ id: r.id, color: r.color, hex: r.hex, option: r.option, price: r.price, compareAt: r.compare_at, cost: r.cost, stock: r.stock })

async function readProducts(run: Query, onlyVariants?: string[]): Promise<Product[]> {
  const where = onlyVariants ? `and p.id in (select product_id from store.variants where id = any($1::uuid[]))` : ''
  const args = onlyVariants ? [onlyVariants] : []
  const rows = await run(
    `select p.*, coalesce(r.n, 0)::int as rn, coalesce(r.a, 0)::float as ra from store.products p
     left join (select product_id, count(*) n, avg(rating) a from store.reviews where status = 'approved' group by 1) r on r.product_id = p.id
     where not p.archived ${where}`, args)
  const vs = await run(`select v.* from store.variants v join store.products p on p.id = v.product_id where not p.archived ${where} order by v.sort`, args)
  const byProduct = new Map<string, Variant[]>()
  for (const v of vs) byProduct.set(v.product_id, [...(byProduct.get(v.product_id) ?? []), toVariant(v)])
  return rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, brand: r.brand, category: r.category, description: r.description, specs: r.specs, fits: r.fits,
    condition: r.condition, battery: r.battery, warrantyMonths: r.warranty_months, optionLabel: r.option_label, mode: r.mode, published: r.published,
    featured: r.featured, art: r.art, images: r.images, variants: byProduct.get(r.id) ?? [], sold: r.sold,
    rating: { avg: Math.round(r.ra * 10) / 10, count: r.rn }, createdAt: iso(r.created_at),
  }))
}

// The catalogue is small and read on every page, so each server keeps it for a few seconds.
// Checkout never uses this copy: it reads and locks the live rows.
const g = globalThis as unknown as { __catalog?: { at: number; data: Promise<Product[]> }; __settings?: { at: number; data: Promise<Settings> } }
const TTL = 15_000
export const dropCaches = () => { g.__catalog = undefined; g.__settings = undefined }

/** Includes cost prices. Pass through publicProduct() before sending to a customer. */
export function allProducts(): Promise<Product[]> {
  if (!g.__catalog || Date.now() - g.__catalog.at > TTL) {
    const data = readProducts(q)
    g.__catalog = { at: Date.now(), data }
    data.catch(() => { g.__catalog = undefined })
  }
  return g.__catalog.data
}
export const freshProducts = () => readProducts(q)

export function getSettings(): Promise<Settings> {
  if (!g.__settings || Date.now() - g.__settings.at > TTL) {
    const data = q(`select data from store.settings`).then(([r]) => ({ ...emptySettings, ...(r?.data ?? {}) }) as Settings)
    g.__settings = { at: Date.now(), data }
    data.catch(() => { g.__settings = undefined })
  }
  return g.__settings.data
}

export const toPromo = (r: any): Promo => ({ code: r.code, kind: r.kind, value: r.value, min: r.min, expiresAt: r.expires_at ? iso(r.expires_at) : null, maxUses: r.max_uses, uses: r.uses, active: r.active })
export const findPromo = async (code: string, run: Query = q, lock = false): Promise<Promo | null> => {
  const [r] = await run(`select * from store.promos where code = $1 ${lock ? 'for update' : ''}`, [code.trim().toUpperCase()])
  return r ? toPromo(r) : null
}

export async function readOrders(where = 'true', args: unknown[] = [], limit = 200): Promise<Order[]> {
  const rows = await q(`select * from store.orders where ${where} order by created_at desc limit ${Math.floor(limit)}`, args)
  if (!rows.length) return []
  const items = await q(`select * from store.order_items where order_id = any($1::uuid[]) order by id`, [rows.map((r) => r.id)])
  return rows.map((r) => ({
    id: r.id, number: r.number, key: r.key, status: r.status, history: r.history, name: r.name, phone: r.phone, zone: r.zone, address: r.address, notes: r.notes,
    payment: r.payment, paid: r.paid, subtotal: r.subtotal, discount: r.discount, delivery: r.delivery, total: r.total, promo: r.promo, createdAt: iso(r.created_at),
    items: items.filter((i) => i.order_id === r.id).map((i) => ({ productId: i.product_id, variantId: i.variant_id, slug: i.slug, name: i.name, label: i.label, art: i.art, hex: i.hex, image: i.image, qty: i.qty, unit: i.unit })),
  }))
}

export class ShopError extends Error {}

export type NewOrder = {
  idempotency: string; items: { variantId: string; qty: number }[]; name: string; phone: string; zoneId: string; address: string; notes: string
  payment: 'cod' | 'whish'; promoCode?: string; expectedTotal: number; userId: string | null
}

export async function createOrder(o: NewOrder): Promise<{ number: string; key: string }> {
  const settings = await getSettings()
  const { tx } = await db()
  const made = await tx(async (run) => {
    // Two quick presses, or a retry after a lost reply, must give one order.
    await run(`select pg_advisory_xact_lock(hashtext($1))`, [o.idempotency])
    const [already] = await run(`select number, key from store.orders where idempotency = $1`, [o.idempotency])
    if (already) return already as { number: string; key: string }

    const ids = o.items.map((i) => i.variantId)
    // Always lock in id order, so two orders for the same goods cannot deadlock.
    await run(`select id from store.variants where id = any($1::uuid[]) order by id for update`, [ids])
    const products = await readProducts(run, ids)
    const promo = o.promoCode ? await findPromo(o.promoCode, run, true) : null
    const quote = priceCart(o.items, products, settings, { zoneId: o.zoneId, promo, promoCode: o.promoCode })
    if (quote.problems.length) throw new ShopError(quote.problems[0])
    if (quote.promoError) throw new ShopError(quote.promoError)
    if (quote.total !== o.expectedTotal) throw new ShopError('A price changed while you were ordering. Check the new total, then place the order again.')
    const zone = settings.zones.find((z) => z.id === o.zoneId)
    if (!zone) throw new ShopError('Choose where to deliver.')
    if (!settings.payments[o.payment]) throw new ShopError('Choose another way to pay.')

    const key = randomBytes(16).toString('base64url')
    const [row] = await run(
      `insert into store.orders (key, idempotency, user_id, history, name, phone, zone, address, notes, payment, subtotal, discount, delivery, total, promo)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id, number, key`,
      [key, o.idempotency, o.userId, JSON.stringify([{ status: 'new', at: new Date().toISOString() }]), o.name, o.phone, zone.name, o.address, o.notes, o.payment, quote.subtotal, quote.discount, quote.delivery, quote.total, quote.promo],
    )
    for (const i of o.items) {
      const p = products.find((x) => x.variants.some((v) => v.id === i.variantId))!
      const v = p.variants.find((x) => x.id === i.variantId)!
      const image = (p.images.find((x) => x.color && x.color === v.color) ?? p.images[0])?.url ?? null
      await run(
        `insert into store.order_items (order_id, product_id, variant_id, slug, name, label, art, hex, image, qty, unit, cost) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [row.id, p.id, v.id, p.slug, p.name, variantLabel(v), p.art, v.hex, image, i.qty, v.price, v.cost ?? null],
      )
      await run(`update store.variants set stock = stock - $2 where id = $1`, [v.id, i.qty])
      await run(`update store.products set sold = sold + $2 where id = $1`, [p.id, i.qty])
    }
    if (quote.promo) await run(`update store.promos set uses = uses + 1 where code = $1`, [quote.promo])
    return { number: row.number as string, key: row.key as string }
  })
  dropCaches()
  return made
}

export async function moveOrder(id: string, to: OrderStatus, allowed: Record<string, string[]>) {
  const { tx } = await db()
  await tx(async (run) => {
    const [o] = await run(`select status, promo from store.orders where id = $1 for update`, [id])
    if (!o) throw new ShopError('This order no longer exists.')
    if (!allowed[o.status].includes(to)) throw new ShopError('Someone already changed this order. Reload to see it.')
    await run(`update store.orders set status = $2, history = history || $3::jsonb, paid = paid or ($2 = 'delivered' and payment = 'cod') where id = $1`, [id, to, JSON.stringify([{ status: to, at: new Date().toISOString() }])])
    if (to === 'cancelled') {
      const items = await run(`select product_id, variant_id, qty from store.order_items where order_id = $1 order by variant_id`, [id])
      for (const i of items) {
        if (i.variant_id) await run(`update store.variants set stock = stock + $2 where id = $1`, [i.variant_id, i.qty])
        if (i.product_id) await run(`update store.products set sold = greatest(0, sold - $2) where id = $1`, [i.product_id, i.qty])
      }
      if (o.promo) await run(`update store.promos set uses = greatest(0, uses - 1) where code = $1`, [o.promo])
    }
  })
  dropCaches()
}

export async function readRequests(): Promise<ShopRequest[]> {
  return (await q(`select * from store.requests order by created_at desc limit 300`)).map((r) => ({ id: r.id, kind: r.kind, status: r.status, name: r.name, phone: r.phone, data: r.data, createdAt: iso(r.created_at) }))
}

export async function readReviews(where: string, args: unknown[] = []): Promise<Review[]> {
  return (await q(`select r.*, p.name as product_name from store.reviews r join store.products p on p.id = r.product_id where ${where} order by r.created_at desc limit 200`, args)).map((r) => ({
    id: r.id, productId: r.product_id, productName: r.product_name, name: r.name, rating: r.rating, body: r.body, status: r.status, createdAt: iso(r.created_at),
  }))
}
