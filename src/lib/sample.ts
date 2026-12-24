import { sampleProducts, sampleSettings, emptySettings } from './seed.ts'
import { hashPassword } from './password.ts'

type Q = (text: string, params?: unknown[]) => Promise<any[]>

export const SAMPLE_OWNER = { email: 'owner@example.com', password: 'sample-owner' }

export async function insertProducts(q: Q) {
  for (const p of sampleProducts) {
    await q(
      `insert into store.products (id, slug, name, brand, category, description, specs, fits, condition, battery, warranty_months, option_label, mode, featured, art, sold, created_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) on conflict do nothing`,
      [p.id, p.slug, p.name, p.brand, p.category, p.description, JSON.stringify(p.specs), JSON.stringify(p.fits), p.condition, p.battery, p.warrantyMonths, p.optionLabel, p.mode, p.featured, p.art, p.sold, p.createdAt],
    )
    for (const [i, v] of p.variants.entries())
      await q(
        `insert into store.variants (id, product_id, color, hex, option, price, compare_at, cost, stock, sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict do nothing`,
        [v.id, p.id, v.color, v.hex, v.option, v.price, v.compareAt, v.cost, v.stock, i],
      )
  }
}

/** Settings a new shop starts with. Never overwrites what is already saved. */
export const insertSettings = (q: Q, sample: boolean) =>
  q(`insert into store.settings (data) values ($1) on conflict do nothing`, [JSON.stringify(sample ? sampleSettings : emptySettings)])

/** If a customer already took this email, the new password replaces theirs and their sessions end. */
export async function insertOwner(q: Q, email: string, password: string) {
  await q(`delete from store.sessions where user_id in (select id from store.users where email = $1)`, [email.trim().toLowerCase()])
  await q(`insert into store.users (email, name, password_hash, role) values ($1, 'Owner', $2, 'owner') on conflict (email) do update set role = 'owner', password_hash = excluded.password_hash`, [email.trim().toLowerCase(), await hashPassword(password)])
}

export async function fillSample(q: Q) {
  await insertSettings(q, true)
  await insertProducts(q)
  await insertOwner(q, SAMPLE_OWNER.email, SAMPLE_OWNER.password)
  await q(`insert into store.promos (code, kind, value, min) values ('WELCOME10', 'percent', 10, 2000) on conflict do nothing`)
}
