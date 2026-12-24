'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { placeOrder, quote as getQuote } from '@/actions/shop'
import { Art } from '@/components/Art'
import { Icon } from '@/components/Icon'
import { Truck } from '@/components/Truck'
import { Area, Field, Qty } from '@/components/ui'
import { calm, cartTotal, pixel, shop, useReady, useShop } from '@/lib/client'
import { money, normalizePhone } from '@/lib/format'
import type { Quote, Settings, User } from '@/lib/types'

export function CheckoutView({ settings, user }: { settings: Pick<Settings, 'zones' | 'payments' | 'freeOver'>; user: User | null }) {
  const router = useRouter()
  const ready = useReady()
  const { cart } = useShop()
  const [zone, setZone] = useState('')
  const [pay, setPay] = useState<'cod' | 'whish'>(settings.payments.cod ? 'cod' : 'whish')
  const [code, setCode] = useState('')
  const [typed, setTyped] = useState('')
  const [q, setQ] = useState<{ for: string; quote: Quote } | null>(null)
  const [error, setError] = useState('')
  // idle, then loading while the order is sent, then go once it is accepted.
  const [drive, setDrive] = useState<'idle' | 'load' | 'go'>('idle')
  const [number, setNumber] = useState('')
  const once = useRef('')

  const items = cart.map((l) => ({ variantId: l.variantId, qty: l.qty }))
  const sig = JSON.stringify([items, zone, code])
  useEffect(() => {
    if (!items.length || drive === 'go') return
    let live = true
    getQuote({ items, zoneId: zone || undefined, promoCode: code || undefined }).then((r) => {
      if (!live) return
      if (r.ok) { setQ({ for: sig, quote: r.quote }); shop.sync(r.quote.lines) } else setError(r.error)
    }).catch(() => live && setError('No connection, so the total is not final. Check your connection, then try again.'))
    return () => { live = false }
    // sig covers items, zone and code
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  useEffect(() => { if (ready && cart.length) pixel('InitiateCheckout', { value: cartTotal(cart) / 100, currency: 'USD' }) }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <div className="checkout" />
  if (!cart.length && drive === 'idle') return <div className="empty page"><div className="empty-world"><Art kind="bank" color="#b5d33d" /></div><h1>Your cart is empty</h1><p>Add something first, then come back to order.</p><Link href="/shop" className="btn">Open the shop</Link></div>

  const fresh = q?.for === sig ? q.quote : null
  const z = settings.zones.find((x) => x.id === zone)
  const pickup = zone === 'pickup'

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (drive !== 'idle') return
    const f = new FormData(e.currentTarget)
    const get = (k: string) => String(f.get(k) ?? '')
    if (!zone) return setError('Choose where to deliver.')
    if (!normalizePhone(get('phone'))) return setError('Enter a phone number we can reach, such as 71 123 456.')
    if (!fresh) return setError('The total is still loading. Wait a second, then press again.')
    if (fresh.problems.length) return setError(fresh.problems[0])
    setError('')
    setDrive('load')
    once.current ||= crypto.randomUUID()
    const began = Date.now()
    const input = { idempotency: once.current, items, name: get('name'), phone: get('phone'), zoneId: zone, address: get('address'), notes: get('notes'), payment: pay, promoCode: fresh.promo ?? undefined, expectedTotal: fresh.total }
    let r: Awaited<ReturnType<typeof placeOrder>> | null = null
    // The same key goes with every try, so a retry can never order twice.
    for (let i = 0; i < 3 && !r; i++) { try { r = await placeOrder(input) } catch { await new Promise((ok) => setTimeout(ok, 900 * (i + 1))) } }
    if (!r?.ok) {
      setDrive('idle')
      setError(r ? r.error : 'We could not reach the shop. Nothing was ordered twice, so it is safe to press again.')
      if (r) { once.current = ''; getQuote({ items, zoneId: zone, promoCode: code || undefined }).then((x) => { if (x.ok) { setQ({ for: sig, quote: x.quote }); shop.sync(x.quote.lines) } }).catch(() => {}) }
      return
    }
    const { number, key } = r
    shop.order(number, key)
    pixel('Purchase', { value: fresh.total / 100, currency: 'USD' })
    setNumber(number)
    const quick = calm()
    await new Promise((ok) => setTimeout(ok, quick ? 0 : Math.max(0, 1150 - (Date.now() - began))))
    setDrive('go')
    await new Promise((ok) => setTimeout(ok, quick ? 200 : 1500))
    shop.clear()
    router.push(`/order/${number}?key=${key}&new=1`)
  }

  return (
    <form className="checkout" onSubmit={submit}>
      <div className="co-form">
        <h1>Checkout</h1>
        {!user && <p className="muted">No account needed. <Link className="link" href="/account">Sign in</Link> if you want this order saved to yours.</p>}
        <fieldset><legend>Who is it for?</legend><div className="two"><Field label="Full name" name="name" autoComplete="name" required minLength={2} defaultValue={user?.name} /><Field label="Phone, ideally on WhatsApp" name="phone" type="tel" autoComplete="tel" placeholder="71 123 456" required defaultValue={user?.phone} /></div></fieldset>
        <fieldset><legend>Where to?</legend>
          <div className="choice">{settings.zones.map((x) => <label key={x.id}><input type="radio" name="zone" value={x.id} checked={zone === x.id} onChange={() => setZone(x.id)} required /><span><b>{x.name}</b><small>{x.eta || ' '}</small></span><em>{x.fee == null ? 'Fee agreed with you' : x.fee === 0 ? 'Free' : money(x.fee)}</em></label>)}</div>
          <div className={'fold' + (zone && !pickup ? ' open' : '')}><div><Area label="Address" name="address" hint="Town, street, building, floor and a landmark." autoComplete="street-address" required={!!zone && !pickup} disabled={!zone || pickup} /></div></div>
          <Area label="Note for us (optional)" name="notes" rows={2} />
        </fieldset>
        <fieldset><legend>How will you pay?</legend><div className="choice">
          {settings.payments.cod && <label><input type="radio" name="pay" checked={pay === 'cod'} onChange={() => setPay('cod')} /><span><b>{pickup ? 'Cash in the shop' : 'Cash on delivery'}</b><small>Check the box, then pay.</small></span></label>}
          {settings.payments.whish && <label><input type="radio" name="pay" checked={pay === 'whish'} onChange={() => setPay('whish')} /><span><b>Whish transfer</b><small>You get the number to pay after you order.</small></span></label>}
        </div></fieldset>
      </div>
      <aside className="co-sum" aria-label="Order summary">
        <h2>Your order</h2>
        <ul className="lines">{cart.map((l) => <li key={l.variantId}><Link href={`/product/${l.slug}`} className="thumb">{l.image ? <img src={l.image} alt="" /> : <Art kind={l.art} color={l.hex} />}</Link><div><b>{l.name}</b><small>{l.label}</small><Qty name={l.name} value={l.qty} max={l.max} onChange={(n) => drive === 'idle' && shop.qty(l.variantId, n)} /></div><span className="line-price">{money(l.price * l.qty)}</span></li>)}</ul>
        <div className="promo"><input aria-label="Discount code" placeholder="Discount code" value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setCode(typed.trim()) } }} /><button type="button" className="btn small ghost" onClick={() => setCode(typed.trim())}>Apply</button></div>
        {fresh?.promoError && <p className="error">{fresh.promoError}</p>}
        {fresh?.promo && <p className="ok"><Icon n="check" size={16} />{fresh.promo} takes off {money(fresh.discount)}</p>}
        <dl className={'sums' + (fresh ? '' : ' busy')}>
          <div><dt>Subtotal</dt><dd>{money(fresh?.subtotal ?? cartTotal(cart))}</dd></div>
          {!!fresh?.discount && <div><dt>Discount</dt><dd>−{money(fresh.discount)}</dd></div>}
          <div><dt>Delivery</dt><dd>{!z ? 'Choose an area' : fresh ? (fresh.delivery == null ? 'Agreed with you' : fresh.delivery === 0 ? 'Free' : money(fresh.delivery)) : '…'}</dd></div>
          <div className="total"><dt>Total</dt><dd key={fresh?.total} className="bump">{money(fresh?.total ?? cartTotal(cart))}</dd></div>
        </dl>
        {fresh && fresh.problems.map((p) => <p className="error" key={p}>{p}</p>)}
        {error && <p className="error" role="alert">{error}</p>}
        <div className={'order-btn ' + drive}>
          <button className="btn lime wide" aria-label="Place order" disabled={drive !== 'idle'}><span>Place order</span></button>
          <Truck label={number} />
          <p className="ordered" role="status">{drive === 'go' && <><span className="tick"><Icon n="check" /></span>Ordered{number && `, ${number}`}</>}</p>
        </div>
        <small className="muted">We contact you to confirm before anything is sent.</small>
      </aside>
    </form>
  )
}
