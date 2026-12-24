'use server'
import { z } from 'zod'
import { requireStaff } from '@/lib/auth'
import { NEXT_STATUS } from '@/lib/catalog'
import { db, q } from '@/lib/db'
import { slugify } from '@/lib/format'
import { hashPassword } from '@/lib/password'
import { dropCaches, moveOrder, ShopError } from '@/lib/store'
import { ORDER_STATUSES, type Product, type Promo, type Result, type Settings } from '@/lib/types'

async function staff<T extends object>(fn: () => Promise<T>, ownerOnly = false): Promise<Result<T>> {
  try {
    await requireStaff(ownerOnly)
    const out = await fn()
    dropCaches()
    return { ok: true, ...out }
  } catch (e) {
    if (e instanceof ShopError) return { ok: false, error: e.message }
    if (e instanceof z.ZodError) return { ok: false, error: `${e.issues[0].path.join(' ')}: ${e.issues[0].message}`.replace(/^: /, '') }
    if (e instanceof Error && e.message === 'Not allowed') return { ok: false, error: 'Your account cannot do this. Sign in as the owner.' }
    console.error(e)
    return { ok: false, error: 'Not saved. Check your connection, then try again.' }
  }
}

const cents = z.number().int().min(0).max(100_000_000)
const text = (n: number) => z.string().trim().max(n)
const link = z.string().trim().max(500).refine((s) => s === '' || /^https:\/\//.test(s), 'must start with https://')
const imageUrl = z.string().max(500).refine((s) => /^(https:\/\/|\/media\/[0-9a-f-]{36}$)/.test(s), 'must be an uploaded photo or an https:// address')

const productShape = z.object({
  id: z.string().max(40), name: text(120).min(2), brand: text(60), category: text(60).min(1), description: text(3000),
  specs: z.array(z.object({ k: text(60), v: text(200) })).max(30), fits: z.array(text(60)).max(80),
  condition: z.enum(['new', 'used']), battery: z.number().int().min(1).max(100).nullable(), warrantyMonths: z.number().int().min(0).max(120),
  optionLabel: text(30), mode: z.enum(['stock', 'preorder', 'ask']), published: z.boolean(), featured: z.boolean(), art: text(30),
  images: z.array(z.object({ url: imageUrl, color: text(40).optional() })).max(20),
  variants: z.array(z.object({
    id: z.string().max(60), color: text(40), hex: z.string().regex(/^#[0-9a-f]{6}$/i), option: text(60),
    price: cents, compareAt: cents.nullable(), cost: cents.nullable().optional(), stock: z.number().int().min(0).max(100_000),
    was: z.number().int().optional(),
  })).min(1, 'Add at least one option with a price.').max(300),
})
/** `was` is the stock the form opened with. Saving applies the difference, so a sale made meanwhile is kept. */
export type ProductInput = Omit<Product, 'slug' | 'sold' | 'rating' | 'createdAt' | 'variants'> & { variants: (Product['variants'][number] & { was?: number })[] }

export async function saveProduct(input: ProductInput): Promise<Result<{ id: string; slug: string }>> {
  return staff(async () => {
    const p = productShape.parse(input)
    const keys = p.variants.map((v) => `${v.color}|${v.option}`.toLowerCase())
    if (new Set(keys).size < keys.length) throw new ShopError('Two rows have the same colour and option. Change or remove one.')
    const cols = [p.name, p.brand, p.category, p.description, JSON.stringify(p.specs), JSON.stringify(p.fits), p.condition, p.battery, p.warrantyMonths, p.optionLabel, p.mode, p.published, p.featured, p.art, JSON.stringify(p.images)]
    return (await db()).tx(async (run) => {
      let id = p.id
      let slug = ''
      if (id === 'new') {
        const base = slugify(p.name) || 'product'
        const taken = new Set((await run(`select slug from store.products where slug like $1`, [base + '%'])).map((r) => r.slug))
        slug = base
        for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
        ;[{ id }] = (await run(
          `insert into store.products (name, brand, category, description, specs, fits, condition, battery, warranty_months, option_label, mode, published, featured, art, images, slug)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning id`, [...cols, slug])) as { id: string }[]
      } else {
        const [r] = await run(
          `update store.products set name=$1, brand=$2, category=$3, description=$4, specs=$5, fits=$6, condition=$7, battery=$8, warranty_months=$9, option_label=$10, mode=$11, published=$12, featured=$13, art=$14, images=$15
           where id = $16 and not archived returning slug`, [...cols, id])
        if (!r) throw new ShopError('This product was removed. Go back to the list.')
        slug = r.slug
      }
      const had = new Set((await run(`select id from store.variants where product_id = $1 for update`, [id])).map((r) => r.id as string))
      const kept = p.variants.filter((v) => had.has(v.id)).map((v) => v.id)
      await run(`delete from store.variants where product_id = $1 and not (id = any($2::uuid[]))`, [id, kept])
      // Park the names first, so two rows can swap colours without breaking the unique rule.
      await run(`update store.variants set option = 'moving ' || id where product_id = $1`, [id])
      for (const [i, v] of p.variants.entries()) {
        const vals = [v.color, v.hex, v.option, v.price, v.compareAt, v.cost ?? null, i]
        if (had.has(v.id))
          await run(`update store.variants set color=$1, hex=$2, option=$3, price=$4, compare_at=$5, cost=$6, sort=$7, stock = greatest(0, stock + $8) where id = $9`, [...vals, v.stock - (v.was ?? v.stock), v.id])
        else await run(`insert into store.variants (color, hex, option, price, compare_at, cost, sort, stock, product_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [...vals, v.stock, id])
      }
      return { id, slug }
    })
  })
}

/** Archived, not erased: past orders still need to name what was sold. */
export async function removeProduct(id: string): Promise<Result> {
  return staff(async () => { await q(`update store.products set archived = true, slug = slug || '-' || left(id::text, 8) where id = $1 and not archived`, [z.uuid().parse(id)]); return {} })
}

export async function adjustStock(variantId: string, by: number): Promise<Result<{ stock: number }>> {
  return staff(async () => {
    const [r] = await q(`update store.variants set stock = greatest(0, stock + $2) where id = $1 returning stock`, [z.uuid().parse(variantId), z.number().int().min(-1000).max(1000).parse(by)])
    if (!r) throw new ShopError('This option was removed. Reload the page.')
    return { stock: r.stock as number }
  })
}

const PHOTO = z.string().max(1_400_000).regex(/^data:image\/(webp|jpeg|png);base64,/)
/** The browser shrinks the photo first. The file's own first bytes decide its type, not its label. */
export async function uploadPhoto(dataUrl: string): Promise<Result<{ url: string }>> {
  return staff(async () => {
    const parsed = PHOTO.safeParse(dataUrl)
    if (!parsed.success) throw new ShopError('Use a JPG, PNG or WebP photo.')
    const bytes = Buffer.from(parsed.data.split(',')[1], 'base64')
    const mime = bytes.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : bytes.subarray(1, 4).toString() === 'PNG' ? 'image/png' : null
    if (!mime) throw new ShopError('Use a JPG, PNG or WebP photo.')
    const [r] = await q(`insert into store.media (mime, bytes) values ($1, $2) returning id`, [mime, bytes])
    return { url: `/media/${r.id}` }
  })
}

export async function setOrderStatus(id: string, to: string): Promise<Result> {
  return staff(async () => { await moveOrder(z.uuid().parse(id), z.enum(ORDER_STATUSES).parse(to), NEXT_STATUS); return {} })
}
export async function setOrderPaid(id: string, paid: boolean): Promise<Result> {
  return staff(async () => { await q(`update store.orders set paid = $2 where id = $1`, [z.uuid().parse(id), z.boolean().parse(paid)]); return {} })
}
/** For a zone with no fixed fee: staff agree the fee with the customer, then record it. */
export async function setOrderDelivery(id: string, fee: number): Promise<Result> {
  return staff(async () => {
    const [r] = await q(`update store.orders set delivery = $2, total = subtotal - discount + $2 where id = $1 and status in ('new', 'confirmed') returning id`, [z.uuid().parse(id), cents.parse(fee)])
    if (!r) throw new ShopError('The fee can only change before the order leaves the shop.')
    return {}
  })
}
export async function setRequestStatus(id: string, status: string): Promise<Result> {
  return staff(async () => { await q(`update store.requests set status = $2 where id = $1`, [z.uuid().parse(id), z.enum(['new', 'contacted', 'done']).parse(status)]); return {} })
}
export async function setReviewStatus(id: string, status: string): Promise<Result> {
  return staff(async () => { await q(`update store.reviews set status = $2 where id = $1`, [z.uuid().parse(id), z.enum(['approved', 'rejected']).parse(status)]); return {} })
}

export async function savePromo(input: Promo): Promise<Result> {
  return staff(async () => {
    const p = z.object({
      code: text(30).toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, 'use 3 or more letters and numbers'), kind: z.enum(['percent', 'fixed']), value: z.number().int().min(1), min: cents,
      expiresAt: z.string().max(40).nullable(), maxUses: z.number().int().min(1).nullable(), active: z.boolean(),
    }).parse(input)
    if (p.kind === 'percent' && p.value > 100) throw new ShopError('A percentage cannot be more than 100.')
    await q(
      `insert into store.promos (code, kind, value, min, expires_at, max_uses, active) values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (code) do update set kind = excluded.kind, value = excluded.value, min = excluded.min, expires_at = excluded.expires_at, max_uses = excluded.max_uses, active = excluded.active`,
      [p.code, p.kind, p.value, p.min, p.expiresAt, p.maxUses, p.active])
    return {}
  })
}
export async function removePromo(code: string): Promise<Result> {
  return staff(async () => { await q(`delete from store.promos where code = $1`, [z.string().max(40).parse(code)]); return {} })
}

export async function saveSettings(input: Settings): Promise<Result> {
  return staff(async () => {
    const s = z.object({
      store: z.object({ whatsapp: text(30), phone: text(30), email: text(200), address: text(300), mapsUrl: link, hours: text(300), instagram: link, facebook: link, tiktok: link }),
      announcement: text(160),
      zones: z.array(z.object({ id: text(40).min(1), name: text(60).min(1, 'needs a name'), fee: cents.nullable(), eta: text(60) })).min(1, 'Keep at least one delivery area.').max(40),
      freeOver: cents,
      payments: z.object({ cod: z.boolean(), whish: z.boolean(), whishNumber: text(30) }),
      categories: z.array(z.object({ slug: text(60).min(1), name: text(60).min(1), art: text(30) })).min(1).max(20),
      devices: z.array(text(60).min(1)).max(100),
      repairs: z.array(z.object({ name: text(80).min(1), from: cents.nullable(), time: text(60) })).max(40),
      policies: z.object({ warranty: text(4000), returns: text(4000), delivery: text(4000) }),
      faq: z.array(z.object({ q: text(200).min(1), a: text(2000).min(1) })).max(40),
      pixelId: z.string().trim().regex(/^\d{0,20}$/, 'is numbers only'),
    }).parse(input)
    if (!s.payments.cod && !s.payments.whish) throw new ShopError('Keep at least one way to pay.')
    if (s.payments.whish && !s.payments.whishNumber) throw new ShopError('Add the Whish number customers should pay to.')
    await q(`insert into store.settings (data) values ($1) on conflict (id) do update set data = excluded.data`, [JSON.stringify(s)])
    return {}
  })
}

export async function addStaff(input: { name: string; email: string; password: string }): Promise<Result> {
  return staff(async () => {
    const s = z.object({ name: text(80).min(2), email: z.string().trim().toLowerCase().pipe(z.email()), password: z.string().min(10, 'use at least 10 characters').max(200) }).parse(input)
    const [r] = await q(`insert into store.users (name, email, password_hash, role) values ($1,$2,$3,'staff') on conflict do nothing returning id`, [s.name, s.email, await hashPassword(s.password)])
    if (!r) throw new ShopError('An account already uses this email. Use another one for staff.')
    return {}
  }, true)
}
export async function removeStaff(id: string): Promise<Result> {
  return staff(async () => { await q(`delete from store.users where id = $1 and role = 'staff'`, [z.uuid().parse(id)]); return {} }, true)
}
