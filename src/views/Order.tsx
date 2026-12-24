'use client'
import Link from 'next/link'
import { useState, type CSSProperties } from 'react'
import { sendReview, trackOrder } from '@/actions/shop'
import { Art } from '@/components/Art'
import { Icon, WhatsApp } from '@/components/Icon'
import { Truck } from '@/components/Truck'
import { Area, Field } from '@/components/ui'
import { useReady, useShop } from '@/lib/client'
import { dayTime, money, waLink } from '@/lib/format'
import { STATUS_LABEL, type Order, type OrderItem, type Settings } from '@/lib/types'

const STAGES = ['new', 'confirmed', 'out', 'delivered'] as const

export function Journey({ order }: { order: Order }) {
  const at = STAGES.indexOf(order.status as (typeof STAGES)[number])
  if (order.status === 'cancelled') return <p className="cancelled">This order was cancelled. Nothing will be sent and there is nothing to pay.</p>
  return (
    <div className="journey" style={{ '--at': at / (STAGES.length - 1) } as CSSProperties}>
      <div className="journey-road"><div className="journey-truck"><Truck /></div></div>
      <ol>{STAGES.map((s, i) => { const h = order.history.find((x) => x.status === s); return <li key={s} className={i <= at ? 'on' : ''} aria-current={i === at ? 'step' : undefined}><b>{STATUS_LABEL[s]}</b><small>{h ? dayTime(h.at) : ' '}</small></li> })}</ol>
    </div>
  )
}

export const orderText = (o: Order) => [
  `Order ${o.number}`, ...o.items.map((i) => `${i.qty} x ${i.name}${i.label ? ` (${i.label})` : ''}: ${money(i.unit * i.qty)}`),
  o.discount ? `Discount: -${money(o.discount)}` : '', `Delivery to ${o.zone}: ${o.delivery == null ? 'to agree' : o.delivery === 0 ? 'free' : money(o.delivery)}`, `Total: ${money(o.total)}`, `${o.name}, ${o.phone}`, o.address,
].filter(Boolean).join('\n')

function ReviewBox({ order, item }: { order: Order; item: OrderItem }) {
  const [n, setN] = useState(0)
  const [s, set] = useState<{ sent?: boolean; error?: string; busy?: boolean }>({})
  if (s.sent) return <p className="sent"><span className="tick"><Icon n="check" /></span>Thank you. Your review shows once we have read it.</p>
  return (
    <form className="form compact" onSubmit={async (e) => {
      e.preventDefault()
      if (!n) return set({ error: 'Choose the stars first.' })
      const body = String(new FormData(e.currentTarget).get('body'))
      set({ busy: true })
      const r = await sendReview({ number: order.number, key: order.key, productId: item.productId, rating: n, body }).catch(() => ({ ok: false as const, error: 'No connection. Try again.' }))
      set(r.ok ? { sent: true } : { error: r.error })
    }}>
      <b>{item.name}</b>
      <div className="star-pick" role="radiogroup" aria-label={`Stars for ${item.name}`}>{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={n === i} aria-label={`${i} of 5`} className={i <= n ? 'on' : ''} onClick={() => setN(i)}><svg viewBox="0 0 24 24"><path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3-5.600 3 1.200-6.200L3 9.500l6.300-.8L12 3Z" /></svg></button>)}</div>
      <Area label="How is it?" name="body" rows={2} required /> {s.error && <p className="error" role="alert">{s.error}</p>}<button className="btn small" disabled={s.busy}>Send review</button>
    </form>
  )
}

export function OrderView({ order, settings, fresh }: { order: Order; settings: Settings; fresh?: boolean }) {
  const { store, payments } = settings
  return (
    <div className="order">
      {fresh ? <div className="thanks"><span className="tick big"><Icon n="check" size={34} /></span><h1>Order {order.number} is in</h1><p>{store.whatsapp ? 'Send it to us on WhatsApp and we will confirm it there.' : `We will contact you on ${order.phone} to confirm it.`}</p></div> : <h1>Order {order.number}</h1>}
      {store.whatsapp && order.status === 'new' && <a className="btn lime wa" href={waLink(store.whatsapp, `Hello iPhone World, please confirm my order.\n\n${orderText(order)}`)}><WhatsApp />Confirm on WhatsApp</a>}
      {order.payment === 'whish' && !order.paid && order.status !== 'cancelled' && payments.whishNumber && <p className="box"><b>Pay {money(order.total)} with Whish to {payments.whishNumber}.</b> Write {order.number} in the note, then send us a screenshot.</p>}
      <Journey order={order} />
      <section className="receipt" aria-label="Receipt">
        <header><img src="/brand/wordmark-on-light.png" alt="iPhone World" width="839" height="279" /><div><b>{order.number}</b><small>{dayTime(order.createdAt)}</small></div></header>
        <ul>{order.items.map((i, k) => <li key={k}><span className="thumb">{i.image ? <img src={i.image} alt="" /> : <Art kind={i.art} color={i.hex} />}</span><div><b>{i.name}</b><small>{i.label}{i.label && ', '}{i.qty} at {money(i.unit)}</small></div><span>{money(i.unit * i.qty)}</span></li>)}</ul>
        <dl className="sums"><div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>{order.discount > 0 && <div><dt>Discount {order.promo}</dt><dd>−{money(order.discount)}</dd></div>}<div><dt>Delivery</dt><dd>{order.delivery == null ? 'Agreed with you' : order.delivery === 0 ? 'Free' : money(order.delivery)}</dd></div><div className="total"><dt>Total</dt><dd>{money(order.total)}</dd></div></dl>
        <p>{order.name}, {order.phone}<br />{order.zone}{order.address && <><br />{order.address}</>}<br />{order.payment === 'cod' ? 'Cash on delivery' : 'Whish transfer'}, {order.paid ? 'paid' : 'not paid yet'}</p>
      </section>
      <p className="order-tools"><button type="button" className="btn ghost" onClick={() => print()}><Icon n="print" size={20} />Print receipt</button><Link href="/shop" className="btn ghost">Keep shopping</Link></p>
      {order.status === 'delivered' && <section className="box"><h2>Tell others how it is</h2>{[...new Map(order.items.map((i) => [i.productId, i])).values()].filter((i) => i.productId).map((i) => <ReviewBox key={i.productId} order={order} item={i} />)}</section>}
    </div>
  )
}

export function TrackView() {
  const { orders } = useShop()
  const ready = useReady()
  const [s, set] = useState<{ order?: Order; error?: string; busy?: boolean }>({})
  return (
    <div className="track">
      <h1>Track your order</h1>
      <form className="form" onSubmit={async (e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        set({ busy: true })
        const r = await trackOrder({ number: String(f.get('number')), phone: String(f.get('phone')) }).catch(() => ({ ok: false as const, error: 'No connection. Try again.' }))
        set(r.ok ? { order: r.order } : { error: r.error })
      }}>
        <div className="two"><Field label="Order number" name="number" placeholder="IW-1001" required /><Field label="Phone used for the order" name="phone" type="tel" autoComplete="tel" placeholder="71 123 456" required /></div>
        {s.error && <p className="error" role="alert">{s.error}</p>}<button className="btn" disabled={s.busy}>{s.busy ? 'Looking' : 'Find my order'}</button>
      </form>
      {s.order && <section className="track-found" key={s.order.id}><h2>Order {s.order.number}</h2><Journey order={s.order} /><Link className="link" href={`/order/${s.order.number}?key=${s.order.key}`}>Open the receipt</Link></section>}
      {ready && orders.length > 0 && <section><h2>Ordered from this device</h2><ul className="pills">{orders.map((o) => <li key={o.number}><Link href={`/order/${o.number}?key=${o.key}`}>{o.number}</Link></li>)}</ul></section>}
    </div>
  )
}
