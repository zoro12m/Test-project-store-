'use server'
import { z } from 'zod'
import { allow, clientIp, currentUser, endSession, isStaff, startSession } from '@/lib/auth'
import { filterProducts, priceCart, publicProduct } from '@/lib/catalog'
import { q } from '@/lib/db'
import { normalizePhone } from '@/lib/format'
import { checkPassword, hashPassword } from '@/lib/password'
import { allProducts, createOrder, findPromo, getSettings, readOrders, ShopError } from '@/lib/store'
import { REQUEST_KINDS, type Order, type Product, type Quote, type Result, type User } from '@/lib/types'

const TOO_MANY = 'Too many tries. Wait a few minutes, then try again.'
const phone = z.string().max(30).transform((s, ctx) => {
  const n = normalizePhone(s)
  if (!n) ctx.addIssue({ code: 'custom', message: 'Enter a phone number we can reach, such as 71 123 456.' })
  return n ?? ''
})
const name = z.string().trim().min(2, 'Enter your name.').max(80, 'That name is too long.')
const items = z.array(z.object({ variantId: z.uuid(), qty: z.number().int().min(1).max(20) })).min(1, 'Your cart is empty.').max(40)
  .refine((a) => new Set(a.map((i) => i.variantId)).size === a.length, 'Your cart lists an item twice.')
const first = (e: z.ZodError) => e.issues[0]?.message ?? 'Check the form, then try again.'

/** Runs an action and turns known problems into a sentence the customer can act on. */
async function guard<T extends object>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, ...(await fn()) }
  } catch (e) {
    if (e instanceof ShopError) return { ok: false, error: e.message }
    if (e instanceof z.ZodError) return { ok: false, error: first(e) }
    console.error(e)
    return { ok: false, error: 'That did not go through. Check your connection, then try again.' }
  }
}

export async function quote(input: { items: { variantId: string; qty: number }[]; zoneId?: string; promoCode?: string }): Promise<Result<{ quote: Quote }>> {
  return guard(async () => {
    const i = z.object({ items, zoneId: z.string().max(40).optional(), promoCode: z.string().trim().max(40).optional() }).parse(input)
    if (i.promoCode && !(await allow(`promo:${await clientIp()}`, 40, 10))) throw new ShopError(TOO_MANY)
    return { quote: priceCart(i.items, await allProducts(), await getSettings(), { zoneId: i.zoneId, promoCode: i.promoCode || undefined, promo: i.promoCode ? await findPromo(i.promoCode) : null }) }
  })
}

export type CheckoutInput = {
  idempotency: string; items: { variantId: string; qty: number }[]; name: string; phone: string; zoneId: string; address: string; notes: string
  payment: 'cod' | 'whish'; promoCode?: string; expectedTotal: number
}
export async function placeOrder(input: CheckoutInput): Promise<Result<{ number: string; key: string }>> {
  return guard(async () => {
    const o = z.object({
      idempotency: z.uuid(), items, name, phone, zoneId: z.string().max(40), address: z.string().trim().max(400), notes: z.string().trim().max(400),
      payment: z.enum(['cod', 'whish']), promoCode: z.string().trim().max(40).optional(), expectedTotal: z.number().int(),
    }).parse(input)
    if (o.zoneId !== 'pickup' && o.address.length < 5) throw new ShopError('Enter the address, with a landmark the driver can find.')
    if (!(await allow(`order:${await clientIp()}`, 10, 60))) throw new ShopError(TOO_MANY)
    const user = await currentUser()
    return createOrder({ ...o, promoCode: o.promoCode || undefined, userId: user?.id ?? null })
  })
}

/** Needs the number and the phone together, so nobody can look up a stranger's address. */
export async function trackOrder(input: { number: string; phone: string }): Promise<Result<{ order: Order }>> {
  return guard(async () => {
    const i = z.object({ number: z.string().trim().max(20), phone }).parse(input)
    if (!(await allow(`track:${await clientIp()}`, 15, 10))) throw new ShopError(TOO_MANY)
    const number = 'IW-' + i.number.replace(/\D/g, '')
    const [order] = await readOrders('number = $1 and phone = $2', [number, i.phone], 1)
    if (!order) throw new ShopError('No order matches that number and phone. Both are on your receipt.')
    return { order }
  })
}

export async function sendRequest(input: { kind: string; name: string; phone: string; data: Record<string, string> }): Promise<Result> {
  return guard(async () => {
    const r = z.object({ kind: z.enum(REQUEST_KINDS), name, phone, data: z.record(z.string().max(40), z.string().trim().max(1000)) }).parse(input)
    if (Object.keys(r.data).length > 12) throw new ShopError('That is too much detail. Shorten it, then send again.')
    if (!(await allow(`request:${await clientIp()}`, 12, 60))) throw new ShopError(TOO_MANY)
    await q(`insert into store.requests (kind, name, phone, data) values ($1, $2, $3, $4)`, [r.kind, r.name, r.phone, JSON.stringify(r.data)])
    return {}
  })
}

/** Only someone holding the receipt of a delivered order can review what was in it. */
export async function sendReview(input: { number: string; key: string; productId: string; rating: number; body: string }): Promise<Result> {
  return guard(async () => {
    const r = z.object({ number: z.string().max(20), key: z.string().max(60), productId: z.uuid(), rating: z.number().int().min(1).max(5), body: z.string().trim().min(3, 'Write a few words about it.').max(1000) }).parse(input)
    const [o] = await readOrders('number = $1 and key = $2', [r.number, r.key], 1)
    if (!o || o.status !== 'delivered' || !o.items.some((i) => i.productId === r.productId)) throw new ShopError('You can review an item once it has been delivered.')
    const rows = await q(`insert into store.reviews (product_id, order_id, name, rating, body) values ($1,$2,$3,$4,$5) on conflict do nothing returning id`, [r.productId, o.id, o.name.split(' ')[0], r.rating, r.body])
    if (!rows.length) throw new ShopError('You already reviewed this item.')
    return {}
  })
}

export async function searchProducts(text: string): Promise<Product[]> {
  const s = z.string().max(80).safeParse(text)
  if (!s.success || s.data.trim().length < 2) return []
  return filterProducts(await allProducts(), { q: s.data }).items.slice(0, 6).map(publicProduct)
}

export async function productsByIds(ids: string[]): Promise<Product[]> {
  const s = z.array(z.string().max(40)).max(60).safeParse(ids)
  if (!s.success) return []
  const all = await allProducts()
  return s.data.flatMap((id) => all.find((p) => p.id === id && p.published) ?? []).map(publicProduct)
}

const email = z.string().trim().toLowerCase().max(200).pipe(z.email('Enter a full email address.'))

export async function signIn(input: { email: string; password: string }): Promise<Result<{ staff: boolean }>> {
  return guard(async () => {
    const i = z.object({ email, password: z.string().max(200) }).parse(input)
    const ok = (await allow(`login:${await clientIp()}`, 20, 15)) && (await allow(`login:${i.email}`, 8, 15))
    if (!ok) throw new ShopError(TOO_MANY)
    const [u] = await q(`select id, password_hash, role from store.users where email = $1`, [i.email])
    if (!(await checkPassword(i.password, u?.password_hash ?? null))) throw new ShopError('That email and password do not match. Try again.')
    await startSession(u.id)
    return { staff: isStaff(u as User) }
  })
}

export async function signUp(input: { name: string; email: string; phone: string; password: string }): Promise<Result<{ staff: boolean }>> {
  return guard(async () => {
    const i = z.object({ name, email, phone, password: z.string().min(8, 'Use at least 8 characters for the password.').max(200) }).parse(input)
    if (!(await allow(`signup:${await clientIp()}`, 6, 60))) throw new ShopError(TOO_MANY)
    const [u] = await q(`insert into store.users (email, name, phone, password_hash) values ($1,$2,$3,$4) on conflict do nothing returning id`, [i.email, i.name, i.phone, await hashPassword(i.password)])
    if (!u) throw new ShopError('An account already uses this email. Sign in instead.')
    await startSession(u.id)
    return { staff: false }
  })
}

export async function signOut() {
  await endSession()
}
