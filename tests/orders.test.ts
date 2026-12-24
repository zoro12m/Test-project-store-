import { randomUUID } from 'node:crypto'
import { beforeAll, expect, test } from 'vitest'
import { NEXT_STATUS } from '@/lib/catalog'
import { q } from '@/lib/db'
import { createOrder, freshProducts, moveOrder, readOrders, type NewOrder } from '@/lib/store'

// Runs on the in-memory database, with the real schema.
let v: { id: string; price: number; stock: number }
const order = (o: Partial<NewOrder> = {}): NewOrder => ({ idempotency: randomUUID(), items: [{ variantId: v.id, qty: 1 }], name: 'Test', phone: '+96171123456', zoneId: 'beirut', address: 'x', notes: '', payment: 'cod', expectedTotal: v.price, userId: null, ...o })
const stock = async () => (await freshProducts()).flatMap((p) => p.variants).find((x) => x.id === v.id)!.stock
beforeAll(async () => { v = (await freshProducts()).find((p) => p.slug === 'iphone-18-pro')!.variants.find((x) => x.stock >= 5)! })

test('pressing twice gives one order and takes stock once', async () => {
  const before = await stock(); const o = order()
  const [a, b] = await Promise.all([createOrder(o), createOrder(o)])
  expect(a).toEqual(b)
  expect(await stock()).toBe(before - 1)
})
test('a changed total is refused and nothing is taken', async () => {
  const before = await stock()
  await expect(createOrder(order({ expectedTotal: 1 }))).rejects.toThrow('price changed')
  expect(await stock()).toBe(before)
})
test('the last piece goes to one customer only', async () => {
  const left = await stock()
  await q(`update store.variants set stock = 1 where id = $1`, [v.id])
  const r = await Promise.allSettled([createOrder(order()), createOrder(order()), createOrder(order())])
  expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
  expect(await stock()).toBe(0)
  await q(`update store.variants set stock = $2 where id = $1`, [v.id, left])
})
test('cancelling returns the stock and the code, once', async () => {
  const before = await stock()
  const { number } = await createOrder(order({ promoCode: 'welcome10', expectedTotal: v.price - Math.round(v.price / 10) }))
  const [o] = await readOrders('number = $1', [number])
  expect(o.promo).toBe('WELCOME10')
  await moveOrder(o.id, 'cancelled', NEXT_STATUS)
  await expect(moveOrder(o.id, 'cancelled', NEXT_STATUS)).rejects.toThrow()
  expect(await stock()).toBe(before)
  expect((await q(`select uses from store.promos where code = 'WELCOME10'`))[0].uses).toBe(0)
})
test('a delivered cash order counts as paid, and steps cannot be skipped', async () => {
  const { number } = await createOrder(order())
  const id = (await readOrders('number = $1', [number]))[0].id
  await expect(moveOrder(id, 'delivered', NEXT_STATUS)).rejects.toThrow()
  for (const s of ['confirmed', 'out', 'delivered'] as const) await moveOrder(id, s, NEXT_STATUS)
  const [o] = await readOrders('id = $1', [id])
  expect(o.paid).toBe(true); expect(o.history).toHaveLength(4)
})
