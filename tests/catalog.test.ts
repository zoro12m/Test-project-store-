import { expect, test } from 'vitest'
import { filterProducts, parseFilters, priceCart, publicProduct, related, saving } from '@/lib/catalog'
import { money, normalizePhone } from '@/lib/format'
import { sampleProducts as all, sampleSettings as settings } from '@/lib/seed'
import type { Promo } from '@/lib/types'

const by = (slug: string) => all.find((p) => p.slug === slug)!
const phone = by('iphone-18-pro')
const v = phone.variants.find((x) => x.stock > 1)!
const promo: Promo = { code: 'TEN', kind: 'percent', value: 10, min: 0, expiresAt: null, maxUses: null, uses: 0, active: true }

test('Lebanese numbers are read however they are typed', () => {
  for (const s of ['71 123 456', '+961 71 123 456', '0096171123456', '96171123456', '071123456']) expect(normalizePhone(s)).toBe('+96171123456')
  for (const s of ['03 123 456', '3123456', '+9613123456', '9613123456']) expect(normalizePhone(s)).toBe('+9613123456')
  expect(normalizePhone('07 123 456')).toBe('+9617123456')
  expect(normalizePhone('+33612345678')).toBe('+33612345678')
  for (const s of ['', '12', '71 123 45', 'hello', '72 123 456']) expect(normalizePhone(s)).toBeNull()
})
test('money', () => { expect(money(124900)).toBe('$1,249'); expect(money(1250)).toBe('$12.50') })

test('search accepts one wrong letter and half-typed words', () => {
  const names = (q: string) => filterProducts(all, { q }).items.map((p) => p.name)
  expect(names('chargr')).toEqual(expect.arrayContaining(['USB-C charger, 40W']))
  expect(names('airp')[0]).toContain('AirPods')
  expect(names('zzzz')).toEqual([])
})
test('a model shows only what fits it, and what fits every iPhone', () => {
  const r = filterProducts(all, { device: 'iPhone 11' }).items
  expect(r.length).toBeGreaterThan(0)
  expect(r.every((p) => p.category !== 'iphones' && (!p.fits.length || p.fits.includes('iPhone 11')))).toBe(true)
})
test('hidden products never show, and a hidden price cannot be found by price', () => {
  expect(filterProducts([{ ...phone, published: false }], {}).total).toBe(0)
  const ask = all.find((p) => p.mode === 'ask')!
  expect(filterProducts([ask], { min: 1 }).total).toBe(0)
  expect(publicProduct(ask).variants.every((x) => x.price === 0)).toBe(true)
})
test('cost never leaves the shop', () => { for (const p of all) expect(JSON.stringify(publicProduct(p))).not.toContain('"cost"') })
test('odd addresses do not break the filters', () => {
  expect(parseFilters({ min: '-5', max: 'x', sort: 'drop', page: ['2', '3'] })).toMatchObject({ min: undefined, max: undefined, sort: undefined, page: 2 })
  expect(filterProducts(all, { page: 999 }).items.length).toBeGreaterThan(0)
})
test('related items are in stock and never the product itself', () => {
  const r = related(all, phone)
  expect(r).toHaveLength(4)
  expect(r.some((p) => p.id === phone.id)).toBe(false)
})
test('saving is a whole percent and never rounds up', () => {
  expect(saving({ ...phone, variants: [{ ...v, price: 6700, compareAt: 10000 }] })).toBe(33)
  expect(saving({ ...phone, variants: [{ ...v, price: 100, compareAt: 90 }] })).toBe(0)
})

const cart = (qty: number, o: object = {}) => priceCart([{ variantId: v.id, qty }], all, settings, o)
test('delivery is charged under the limit and free over it', () => {
  const glass = by('tempered-glass-two-pack'); const g = glass.variants.find((x) => x.stock > 0)!
  const small = priceCart([{ variantId: g.id, qty: 1 }], all, settings, { zoneId: 'beirut' })
  expect(small.delivery).toBe(300); expect(small.total).toBe(g.price + 300)
  expect(cart(1, { zoneId: 'beirut' }).delivery).toBe(0)
})
test('codes: percent, fixed, minimum, expired, used up, switched off', () => {
  expect(cart(1, { promo, promoCode: 'TEN' }).discount).toBe(Math.round(v.price / 10))
  expect(cart(1, { promo: { ...promo, kind: 'fixed', value: 99_999_999 }, promoCode: 'TEN' }).total).toBe(0)
  for (const bad of [{ min: 99_999_999 }, { expiresAt: '2020-01-01T00:00:00Z' }, { maxUses: 1, uses: 1 }, { active: false }]) {
    const q = cart(1, { promo: { ...promo, ...bad }, promoCode: 'TEN' })
    expect(q.discount).toBe(0); expect(q.promoError).toBeTruthy(); expect(q.promo).toBeNull()
  }
  expect(cart(1, { promo: null, promoCode: 'NOPE' }).promoError).toBeTruthy()
})
test('a cart cannot hold more than the stock, or something no longer sold', () => {
  expect(cart(v.stock + 1).problems).toHaveLength(1)
  expect(priceCart([{ variantId: 'gone', qty: 1 }], all, settings, {}).problems).toHaveLength(1)
})
