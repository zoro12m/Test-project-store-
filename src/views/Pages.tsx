'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { productsByIds, signIn, signOut, signUp } from '@/actions/shop'
import { Art } from '@/components/Art'
import { Icon, WhatsApp } from '@/components/Icon'
import { Area, Card, Field, Pic, Price, RequestForm, Select } from '@/components/ui'
import { fromPrice, inStock } from '@/lib/catalog'
import { calm, lookOf, shop, useReady, useShop } from '@/lib/client'
import { day, money, waLink } from '@/lib/format'
import { STATUS_LABEL, type Order, type Product, type Settings, type User } from '@/lib/types'

export function RepairView({ settings, what }: { settings: Settings; what?: string }) {
  const { device } = useShop()
  const [model, setModel] = useState('')
  const [job, setJob] = useState(what ?? '')
  const m = model || device
  const chosen = settings.repairs.find((r) => r.name === job)
  return (
    <div className="service">
      <div className="service-pic"><div className="pp-disc" /><Art key={m} kind={lookOf(m).art} color={lookOf(m).color} /></div>
      <div>
        <h1>Repair</h1><p className="lead">Tell us what broke. We reply with a price, and you decide after that.</p>
        <RequestForm kind="repair" button="Ask for a price" done="Sent. We will message you with the price." data={{ problem: job, model: m }}>
          <fieldset><legend>What is wrong?</legend><div className="choice two-col">{settings.repairs.map((r) => <label key={r.name}><input type="radio" name="job" checked={job === r.name} onChange={() => setJob(r.name)} required /><span><b>{r.name}</b>{r.time && <small>{r.time}</small>}</span><em>{r.from != null ? `from ${money(r.from)}` : ''}</em></label>)}</div></fieldset>
          <Select label="Which iPhone?" value={m} onChange={(e) => setModel(e.target.value)} required><option value="">Choose a model</option>{settings.devices.map((d) => <option key={d}>{d}</option>)}</Select>
          <Area label="What happened? (optional)" name="details" />
          {chosen?.from != null && <p className="muted">{chosen.name} starts at {money(chosen.from)}. The final price depends on the model.</p>}
        </RequestForm>
      </div>
    </div>
  )
}

export function TradeView({ settings, phones }: { settings: Settings; phones: Product[] }) {
  const { device } = useShop()
  const [model, setModel] = useState('')
  const m = model || device
  return (
    <div className="service">
      <div className="service-pic"><div className="pp-disc" /><Art key={m} kind={lookOf(m).art} color={lookOf(m).color} /></div>
      <div>
        <h1>Trade in your iPhone</h1><p className="lead">Tell us its condition and we reply with an offer. We check the phone when you bring it.</p>
        <RequestForm kind="tradein" button="Get my offer" done="Sent. We will message you with an offer." data={{ model: m }}>
          <Select label="Your iPhone" value={m} onChange={(e) => setModel(e.target.value)} required><option value="">Choose a model</option>{settings.devices.map((d) => <option key={d}>{d}</option>)}</Select>
          <div className="two"><Select label="Storage" name="storage" required defaultValue=""><option value="" disabled>Choose</option>{['64GB', '128GB', '256GB', '512GB', '1TB', '2TB'].map((s) => <option key={s}>{s}</option>)}</Select><Field label="Battery health, in %" name="battery" inputMode="numeric" pattern="\d{1,3}" hint="Settings, Battery, Battery Health." /></div>
          <fieldset><legend>What shape is it in?</legend><div className="choice">{[['Like new', 'No marks anywhere'], ['Light wear', 'Small scratches, everything works'], ['Damaged', 'A crack, a dent or a part that fails']].map(([a, b]) => <label key={a}><input type="radio" name="shape" value={a} required /><span><b>{a}</b><small>{b}</small></span></label>)}</div></fieldset>
          <Select label="What would you like instead? (optional)" name="wants" defaultValue=""><option value="">Cash, or I have not decided</option>{phones.map((p) => <option key={p.id}>{p.name}</option>)}</Select>
        </RequestForm>
      </div>
    </div>
  )
}

export function HelpView({ settings }: { settings: Settings }) {
  const { store: s, policies: p, zones, faq } = settings
  const contact = s.whatsapp || s.phone || s.email || s.address
  return (
    <div className="help">
      <h1>Help and contact</h1>
      <section><h2>Delivery</h2>{p.delivery ? <p className="pre">{p.delivery}</p> : null}<table><thead><tr><th>Area</th><th>Time</th><th>Fee</th></tr></thead><tbody>{zones.map((z) => <tr key={z.id}><td>{z.name}</td><td>{z.eta || 'Agreed with you'}</td><td>{z.fee == null ? 'Agreed with you' : z.fee === 0 ? 'Free' : money(z.fee)}</td></tr>)}</tbody></table>{settings.freeOver > 0 && <p>Free delivery from {money(settings.freeOver)}.</p>}</section>
      <section><h2>Warranty</h2><p className="pre">{p.warranty || 'Each product page says how long its warranty lasts. Keep your order number: it is your proof of purchase.'}</p></section>
      <section><h2>Returns</h2><p className="pre">{p.returns || 'Something wrong with your order? Contact us with your order number before you use the item.'}</p></section>
      <section className="ask"><h2>Common questions</h2><div>{faq.map((f) => <details key={f.q}><summary>{f.q}<Icon n="plus" /></summary><p>{f.a}</p></details>)}</div></section>
      <section id="contact"><h2>Contact us</h2>
        {contact && <p>{s.address && <>{s.mapsUrl ? <a className="link" href={s.mapsUrl}>{s.address}</a> : s.address}<br /></>}{s.hours && <>{s.hours}<br /></>}{s.phone && <><a className="link" href={`tel:${s.phone}`}>{s.phone}</a><br /></>}{s.email && <a className="link" href={`mailto:${s.email}`}>{s.email}</a>}</p>}
        {s.whatsapp && <a className="btn lime wa" href={waLink(s.whatsapp, 'Hello iPhone World, I have a question.')}><WhatsApp />Message us on WhatsApp</a>}
        <RequestForm kind="message" button="Send message" done="Sent. We will reply on the number you gave."><Area label="Your message" name="message" required /></RequestForm>
      </section>
    </div>
  )
}

function useProducts(ids: string[]) {
  const key = ids.join()
  const [got, set] = useState<{ key: string; items: Product[] } | null>(null)
  useEffect(() => { let live = true; productsByIds(key ? key.split(',') : []).then((items) => live && set({ key, items })).catch(() => live && set({ key, items: [] })); return () => { live = false } }, [key])
  return got ? got.items.filter((p) => ids.includes(p.id)) : null
}

export function SavedView() {
  const { saved } = useShop()
  const items = useProducts(saved)
  const ready = useReady()
  if (ready && !saved.length) return <div className="empty page"><div className="empty-world"><Art kind="buds" /></div><h1>Nothing saved yet</h1><p>Press the heart on anything you like. It stays on this device.</p><Link className="btn" href="/shop">Open the shop</Link></div>
  return <div className="shop"><div className="shop-head"><h1>Saved</h1></div>{items && <div className="grid">{items.map((p) => <Card key={p.id} p={p} />)}</div>}</div>
}

export function CompareView({ phones }: { phones: Product[] }) {
  const { compare } = useShop()
  const chosen = compare.flatMap((id) => phones.find((p) => p.id === id) ?? [])
  // With nothing chosen yet, show the first two so the page is useful at once.
  const picked = chosen.length ? chosen : phones.slice(0, 2)
  const rows = [...new Set(picked.flatMap((p) => p.specs.map((s) => s.k)))]
  const cell = (p: Product, k: string) => p.specs.find((s) => s.k === k)?.v ?? 'Not listed'
  return (
    <div className="compare">
      <h1>Compare iPhones</h1><p className="lead">Choose up to three.</p>
      <div className="pick-row">{phones.map((p) => <button key={p.id} type="button" aria-pressed={compare.includes(p.id)} onClick={() => shop.compare(p.id)}><Pic p={p} hex={p.variants[0]?.hex} />{p.name}</button>)}</div>
      {picked.length > 0 && <div className="scroll"><table style={{ minWidth: 150 + picked.length * 190 }}>
        <thead><tr><td />{picked.map((p) => <th key={p.id} scope="col"><Link href={`/product/${p.slug}`}><Pic p={p} hex={p.variants[0]?.hex} />{p.name}</Link></th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">Price</th>{picked.map((p) => <td key={p.id}><Price p={p} /></td>)}</tr>
          <tr><th scope="row">Storage</th>{picked.map((p) => <td key={p.id}>{[...new Set(p.variants.map((v) => v.option))].join(', ')}</td>)}</tr>
          {rows.map((k) => <tr key={k}><th scope="row">{k}</th>{picked.map((p) => <td key={p.id}>{cell(p, k)}</td>)}</tr>)}
          <tr><th scope="row">Colours</th>{picked.map((p) => <td key={p.id}><span className="dots big">{[...new Map(p.variants.filter((v) => v.color).map((v) => [v.color, v])).values()].map((v) => <i key={v.color} title={v.color} style={{ background: v.hex }} />)}</span></td>)}</tr>
          <tr><th scope="row">Warranty</th>{picked.map((p) => <td key={p.id}>{p.warrantyMonths ? `${p.warrantyMonths} months` : 'Ask us'}</td>)}</tr>
          <tr><th scope="row">In stock</th>{picked.map((p) => <td key={p.id}>{p.mode === 'ask' ? 'Ask us' : inStock(p) ? 'Yes' : 'No'}</td>)}</tr>
        </tbody></table></div>}
    </div>
  )
}

const inches = (p: Product) => parseFloat(p.specs.find((s) => /^screen/i.test(s.k))?.v ?? '') || 0
const gb = (s: string) => parseFloat(s) * (/TB/i.test(s) ? 1024 : 1) || 0
export function FinderView({ phones }: { phones: Product[] }) {
  const [a, setA] = useState<number[]>([])
  const qs = [
    { q: 'How much do you want to spend?', o: ['Up to $750', 'Up to $1,150', 'More is fine'] },
    { q: 'What size feels right?', o: ['Fits a small hand', 'As large as possible', 'I do not mind'] },
    { q: 'How many photos and videos do you keep?', o: ['Not many', 'A lot', 'Everything, forever'] },
  ]
  const cap = [75000, 115000, Infinity][a[0]] ?? Infinity
  const need = [0, 256, 512][a[2]] ?? 0
  const found = a.length < 3 ? [] : phones.flatMap((p) => {
    if (p.mode !== 'stock') return []
    const v = p.variants.filter((x) => x.stock > 0 && x.price <= cap && gb(x.option) >= need).sort((x, y) => x.price - y.price)[0]
    const size = inches(p)
    if (!v || (a[1] === 0 && size > 6.3) || (a[1] === 1 && size < 6.5)) return []
    return [{ p, v }]
  }).sort((x, y) => (a[0] === 2 ? y.v.price - x.v.price : y.p.sold - x.p.sold)).slice(0, 3)
  return (
    <div className="finder">
      <div className="finder-dots" aria-hidden="true">{qs.map((_, i) => <i key={i} className={i < a.length ? 'on' : i === a.length ? 'now' : ''} />)}</div>
      {a.length < 3 ? (
        <section key={a.length} className="finder-q"><h1>{qs[a.length].q}</h1><div>{qs[a.length].o.map((o, i) => <button key={o} type="button" className="btn ghost" onClick={() => setA([...a, i])}>{o}</button>)}</div>{a.length > 0 && <button type="button" className="link" onClick={() => setA(a.slice(0, -1))}>Back</button>}</section>
      ) : (
        <section className="finder-q" key="end"><h1>{found.length ? 'We would look at these' : 'Nothing in stock matches all three'}</h1>
          {found.length ? <div className="finder-out">{found.map(({ p, v }) => <Link key={p.id} href={`/product/${p.slug}?color=${encodeURIComponent(v.color)}`} className="finder-card"><Pic p={p} color={v.color} hex={v.hex} /><h2>{p.name}</h2><p>{v.option} in {v.color}</p><b>{money(v.price)}</b></Link>)}</div> : <p>Change one answer, or ask us: we may be able to order it.</p>}
          <button type="button" className="btn ghost" onClick={() => setA([])}>Start again</button></section>
      )}
    </div>
  )
}

/** The dark side slides across with a liquid edge: each point along it follows its own small delay. */
function useLiquid(open: boolean, path: React.RefObject<SVGPathElement | null>) {
  const at = useRef(open ? 1 : 0)
  useLayoutEffect(() => {
    const el = path.current
    if (!el) return
    const N = 9
    const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c < 0.5 ? 4 * c ** 3 : 1 - (-2 * c + 2) ** 3 / 2 }
    // k runs from 0 (dark on the left) to 1 (dark on the right). The front edge crosses first and the back edge follows.
    const draw = (k: number, w: number) => {
      const front: [number, number][] = []
      const back: [number, number][] = []
      for (let i = 0; i < N; i++) {
        const f = i / (N - 1)
        const y = -1 + f * 102
        const lag = 0.16 * (0.5 + 0.5 * Math.sin(i * 0.9 + w))
        // At rest the edge is an arc, like the slice through the logo.
        const arc = 9 * Math.sin(f * Math.PI)
        const a = ease((k - lag * 0.6) / 0.56)
        const b = ease((k - 0.28 - lag) / 0.56)
        front.push([44 + arc + a * (58 - arc), y])
        back.push([-2 + b * (58 - arc), y])
      }
      const curve = (pts: [number, number][]) => pts.slice(1).map(([x1, y1], i) => { const [x0, y0] = pts[i]; const my = (y0 + y1) / 2; return `C${x0} ${my} ${x1} ${my} ${x1} ${y1}` }).join('')
      const r = [...back].reverse()
      el.setAttribute('d', `M${front[0]}${curve(front)}L${r[0]}${curve(r)}Z`)
    }
    const to = open ? 1 : 0
    if (at.current === to || calm()) { at.current = to; draw(to, 0); return }
    at.current = to
    const w = Math.random() * 6
    const t0 = performance.now()
    let raf = requestAnimationFrame(function step(now) { const t = Math.min(1, (now - t0) / 1000); draw(to ? t : 1 - t, w); if (t < 1) raf = requestAnimationFrame(step) })
    return () => cancelAnimationFrame(raf)
  }, [open, path])
}

export function SignView({ hint }: { hint?: { email: string; password: string } }) {
  const router = useRouter()
  const [make, setMake] = useState(false)
  const [moved, setMoved] = useState(false)
  const [s, set] = useState<{ error?: string; busy?: boolean }>({})
  const path = useRef<SVGPathElement>(null)
  useLiquid(make, path)
  const run = (fn: (f: Record<string, string>) => ReturnType<typeof signIn>) => async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]))
    set({ busy: true })
    const r = await fn(f).catch(() => ({ ok: false as const, error: 'No connection. Try again.' }))
    if (!r.ok) return set({ error: r.error })
    router.push(r.staff ? '/admin' : '/account')
    router.refresh()
  }
  const swap = (to: boolean) => { set({}); setMake(to); setMoved(true) }
  return (
    <div className={'sign' + (make ? ' make' : moved ? ' back' : '')}>
      <svg className="sign-ink" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path ref={path} /></svg>
      <div className="sign-say" aria-hidden={make} inert={make}><img src="/brand/icon-512.png" alt="" width="84" height="84" /><h2>Good to see you</h2><p>Your orders and receipts are inside.</p><button type="button" className="btn on-ink" onClick={() => swap(true)}>Create an account</button></div>
      <div className="sign-say right" aria-hidden={!make} inert={!make}><img src="/brand/icon-512.png" alt="" width="84" height="84" /><h2>Been here before?</h2><p>Sign in and pick up where you left off.</p><button type="button" className="btn on-ink" onClick={() => swap(false)}>Sign in</button></div>
      <form className="sign-form right" onSubmit={run((f) => signIn({ email: f.email, password: f.password }))} inert={make}>
        <h1>Sign in</h1><Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={hint?.email} /><Field label="Password" name="password" type="password" autoComplete="current-password" required defaultValue={hint?.password} />
        {!make && s.error && <p className="error" role="alert">{s.error}</p>}<button className="btn lime wide" disabled={s.busy}>Sign in</button>{hint && <small className="muted">Sample shop: these details open the owner’s dashboard.</small>}
        <button type="button" className="link sign-alt" onClick={() => swap(true)}>New here? Create an account</button>
      </form>
      <form className="sign-form" onSubmit={run((f) => signUp({ name: f.name, email: f.email, phone: f.phone, password: f.password }))} inert={!make}>
        <h1>Create your account</h1><Field label="Name" name="name" autoComplete="name" required minLength={2} /><Field label="Phone" name="phone" type="tel" autoComplete="tel" placeholder="71 123 456" required /><Field label="Email" name="email" type="email" autoComplete="email" required /><Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters." required />
        {make && s.error && <p className="error" role="alert">{s.error}</p>}<button className="btn lime wide" disabled={s.busy}>Create account</button>
        <button type="button" className="link sign-alt" onClick={() => swap(false)}>Have an account? Sign in</button>
      </form>
    </div>
  )
}

export function AccountView({ user, orders }: { user: User; orders: Order[] }) {
  const router = useRouter()
  return (
    <div className="account">
      <div className="shop-head"><h1>Hello, {user.name.split(' ')[0]}</h1><button type="button" className="btn small ghost" onClick={async () => { await signOut(); router.push('/'); router.refresh() }}>Sign out</button></div>
      {user.role !== 'customer' && <p><Link className="btn" href="/admin">Open the dashboard</Link></p>}
      <h2>Your orders</h2>
      {orders.length ? <ul className="order-list">{orders.map((o) => <li key={o.id}><Link href={`/order/${o.number}?key=${o.key}`}><span className="thumbs">{o.items.slice(0, 3).map((i, k) => <span className="thumb" key={k}>{i.image ? <img src={i.image} alt="" /> : <Art kind={i.art} color={i.hex} />}</span>)}</span><span><b>{o.number}</b><small>{day(o.createdAt)}</small></span><span className={'status s-' + o.status}>{STATUS_LABEL[o.status]}</span><b>{money(o.total)}</b></Link></li>)}</ul> : <p className="muted">No orders yet. Orders you place while signed in show here.</p>}
    </div>
  )
}
