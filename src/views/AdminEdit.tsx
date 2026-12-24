'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import * as api from '@/actions/admin'
import { ART_KINDS } from '@/components/Art'
import { Icon } from '@/components/Icon'
import { Area, Field, Pic, Select } from '@/components/ui'
import { slugify } from '@/lib/format'
import type { Product, Settings, User } from '@/lib/types'
import { useAct } from './Admin'

/** Shrinks a photo in the browser, so uploads are quick and pages stay light. */
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  for (const q of [0.86, 0.7, 0.5]) { const u = c.toDataURL('image/webp', q); if (u.length < 900_000) return u }
  return c.toDataURL('image/jpeg', 0.6)
}

type Row = { id: string; color: string; hex: string; option: string; price: string; compareAt: string; cost: string; stock: string; was: number }
const dollars = (c: number | null | undefined) => (c == null ? '' : String(c / 100))
const cents = (s: string) => Math.round(Number(s) * 100)

export function ProductEdit({ product, settings }: { product: Product | null; settings: Settings }) {
  const router = useRouter()
  const { act, busy, note, error } = useAct()
  const blank: Product = { id: 'new', slug: '', name: '', brand: '', category: settings.categories[0]?.slug ?? '', description: '', specs: [], fits: [], condition: 'new', battery: null, warrantyMonths: 0, optionLabel: 'Model', mode: 'stock', published: true, featured: false, art: 'case', images: [], variants: [], sold: 0, rating: { avg: 0, count: 0 }, createdAt: '' }
  const [p, setP] = useState<Product>(product ?? blank)
  const set = (c: Partial<Product>) => setP((x) => ({ ...x, ...c }))
  const [rows, setRows] = useState<Row[]>((product?.variants ?? []).map((v) => ({ id: v.id, color: v.color, hex: v.hex, option: v.option, price: dollars(v.price), compareAt: dollars(v.compareAt), cost: dollars(v.cost), stock: String(v.stock), was: v.stock })))
  const edit = (i: number, c: Partial<Row>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...c } : x)))
  const row = (c: Partial<Row> = {}): Row => ({ id: 'new-' + crypto.randomUUID(), color: '', hex: '#2b2d2f', option: '', price: rows.at(-1)?.price ?? '', compareAt: '', cost: rows.at(-1)?.cost ?? '', stock: '0', was: 0, ...c })
  const [up, setUp] = useState('')
  const [sure, setSure] = useState(false)
  const colors = [...new Set(rows.map((r) => r.color).filter(Boolean))]

  const upload = async (files: FileList | null) => {
    for (const f of files ?? []) {
      setUp(`Uploading ${f.name}`)
      try {
        const r = await api.uploadPhoto(await shrink(f))
        if (!r.ok) { setUp(r.error); return }
        setP((x) => ({ ...x, images: [...x.images, { url: r.url }] }))
      } catch { setUp(`${f.name} could not be read. Try a JPG or PNG.`); return }
    }
    setUp('')
  }
  const save = () => act('save', () => api.saveProduct({
    ...p, variants: (rows.length ? rows : [row()]).map((r) => ({ id: r.id, color: r.color.trim(), hex: r.hex, option: r.option.trim(), price: cents(r.price || '0'), compareAt: r.compareAt ? cents(r.compareAt) : null, cost: r.cost ? cents(r.cost) : null, stock: Math.max(0, Math.round(Number(r.stock) || 0)), was: r.was })),
  }), () => router.push('/admin/products'))

  return (
    <form className="edit" onSubmit={(e) => { e.preventDefault(); save() }}>{note}
      <div className="admin-head"><Link href="/admin/products" className="icon-btn" aria-label="Back to products"><Icon n="back" /></Link><h1>{product ? product.name : 'New product'}</h1>{product && <Link className="btn ghost" href={`/product/${product.slug}`}>See it in the shop</Link>}<button className="btn lime" disabled={busy === 'save'}>{busy === 'save' ? 'Saving' : 'Save product'}</button></div>
      <div className="edit-cols"><div>
        <section className="pane"><Field label="Name" value={p.name} onChange={(e) => set({ name: e.target.value })} required minLength={2} /><Area label="Description" value={p.description} onChange={(e) => set({ description: e.target.value })} />
          <div className="two"><Select label="Category" value={p.category} onChange={(e) => set({ category: e.target.value })}>{settings.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select><Field label="Brand (optional)" value={p.brand} onChange={(e) => set({ brand: e.target.value })} /></div></section>
        <section className="pane"><header><h2>Options, prices and stock</h2></header>
          <div className="field narrow"><label htmlFor="ol">What the second column means</label><input id="ol" value={p.optionLabel} onChange={(e) => set({ optionLabel: e.target.value })} placeholder="Model, Storage, Length" /></div>
          <div className="scroll"><table className="var"><thead><tr><th>Colour</th><th>{p.optionLabel || 'Option'}</th><th>Price $</th><th>Before $</th><th>Cost $</th><th>Stock</th><th><span className="sr">Remove</span></th></tr></thead><tbody>{rows.map((r, i) => <tr key={r.id}><td><span className="color"><input type="color" aria-label="Colour sample" value={r.hex} onChange={(e) => edit(i, { hex: e.target.value })} /><input aria-label="Colour name" value={r.color} onChange={(e) => edit(i, { color: e.target.value })} /></span></td><td><input aria-label="Option" value={r.option} list="devices" onChange={(e) => edit(i, { option: e.target.value })} /></td><td><input aria-label="Price" type="number" min="0" step="0.01" required value={r.price} onChange={(e) => edit(i, { price: e.target.value })} /></td><td><input aria-label="Price before discount" type="number" min="0" step="0.01" value={r.compareAt} onChange={(e) => edit(i, { compareAt: e.target.value })} /></td><td><input aria-label="Cost" type="number" min="0" step="0.01" value={r.cost} onChange={(e) => edit(i, { cost: e.target.value })} /></td><td><input aria-label="Stock" type="number" min="0" step="1" value={r.stock} onChange={(e) => edit(i, { stock: e.target.value })} /></td><td><button type="button" className="icon-btn" aria-label="Remove this row" onClick={() => setRows(rows.filter((_, k) => k !== i))}><Icon n="trash" size={18} /></button></td></tr>)}</tbody></table></div>
          <datalist id="devices">{settings.devices.map((d) => <option key={d} value={d} />)}</datalist>
          <div className="actions"><button type="button" className="btn small ghost" onClick={() => setRows([...rows, row()])}><Icon n="plus" size={16} />Add a row</button>{p.fits.length > 0 && <button type="button" className="btn small ghost" onClick={() => { const cs = colors.length ? colors : ['']; const have = new Set(rows.map((r) => `${r.color}|${r.option}`)); setRows([...rows.filter((r) => r.option || r.price), ...p.fits.flatMap((d) => cs.filter((c) => !have.has(`${c}|${d}`)).map((c) => row({ color: c, option: d, hex: rows.find((r) => r.color === c)?.hex ?? '#2b2d2f' })))]) }}>Add a row for each iPhone it fits</button>}</div>
          <small className="muted">Cost is only for you. Customers never see it.</small></section>
        <section className="pane"><header><h2>Fits these iPhones</h2></header><p className="muted">Leave all off if it works with any iPhone.</p><div className="ticks">{settings.devices.map((d) => <label key={d}><input type="checkbox" checked={p.fits.includes(d)} onChange={(e) => set({ fits: e.target.checked ? [...p.fits, d] : p.fits.filter((x) => x !== d) })} />{d}</label>)}</div></section>
        <section className="pane"><header><h2>Details</h2></header>{p.specs.map((s, i) => <div className="spec" key={i}><input aria-label="Name" placeholder="Screen" value={s.k} onChange={(e) => set({ specs: p.specs.map((x, k) => (k === i ? { ...x, k: e.target.value } : x)) })} /><input aria-label="Value" placeholder="6.3 inch" value={s.v} onChange={(e) => set({ specs: p.specs.map((x, k) => (k === i ? { ...x, v: e.target.value } : x)) })} /><button type="button" className="icon-btn" aria-label="Remove" onClick={() => set({ specs: p.specs.filter((_, k) => k !== i) })}><Icon n="trash" size={18} /></button></div>)}<button type="button" className="btn small ghost" onClick={() => set({ specs: [...p.specs, { k: '', v: '' }] })}><Icon n="plus" size={16} />Add a detail</button></section>
      </div><div>
        <section className="pane"><header><h2>Photos</h2></header><div className="photos">{p.images.map((im, i) => <div key={im.url}><img src={im.url} alt="" /><select aria-label="Colour in this photo" value={im.color ?? ''} onChange={(e) => set({ images: p.images.map((x, k) => (k === i ? { url: x.url, ...(e.target.value ? { color: e.target.value } : {}) } : x)) })}><option value="">All colours</option>{colors.map((c) => <option key={c}>{c}</option>)}</select><div>{i > 0 && <button type="button" className="icon-btn" aria-label="Move earlier" onClick={() => { const a = [...p.images]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ images: a }) }}><Icon n="back" size={16} /></button>}<button type="button" className="icon-btn" aria-label="Remove photo" onClick={() => set({ images: p.images.filter((_, k) => k !== i) })}><Icon n="trash" size={16} /></button></div></div>)}</div>
          <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files) }}><input type="file" accept="image/*" multiple onChange={(e) => { upload(e.target.files); e.target.value = '' }} /><Icon n="plus" />Add photos</label>{up && <p role="status" className="muted">{up}</p>}
          {!p.images.length && <><p className="muted">Until you add a photo, the shop shows this drawing.</p><div className="art-pick">{ART_KINDS.map((k) => <button key={k} type="button" aria-label={k} aria-pressed={p.art === k} onClick={() => set({ art: k })}><Pic p={{ art: k, images: [] }} hex={rows[0]?.hex} /></button>)}</div></>}</section>
        <section className="pane"><header><h2>Selling</h2></header>
          <Select label="How it sells" value={p.mode} onChange={(e) => set({ mode: e.target.value as Product['mode'] })}><option value="stock">From stock</option><option value="preorder">Pre-order, no payment</option><option value="ask">Price on request</option></Select>
          <div className="two"><Select label="Condition" value={p.condition} onChange={(e) => set({ condition: e.target.value as Product['condition'] })}><option value="new">New</option><option value="used">Pre-owned</option></Select><Field label="Warranty, months" type="number" min="0" value={p.warrantyMonths} onChange={(e) => set({ warrantyMonths: Number(e.target.value) })} /></div>
          {p.condition === 'used' && <Field label="Battery health, %" type="number" min="1" max="100" value={p.battery ?? ''} onChange={(e) => set({ battery: e.target.value ? Number(e.target.value) : null })} />}
          <label className="check"><input type="checkbox" checked={p.published} onChange={(e) => set({ published: e.target.checked })} />Show in the shop</label><label className="check"><input type="checkbox" checked={p.featured} onChange={(e) => set({ featured: e.target.checked })} />Show first on the home page</label></section>
        {product && <section className="pane">{sure ? <><p>Remove {product.name} from the shop? Past orders keep its name.</p><div className="actions"><button type="button" className="btn small danger" onClick={() => act('rm', () => api.removeProduct(product.id), () => router.push('/admin/products'))}>Yes, remove it</button><button type="button" className="btn small ghost" onClick={() => setSure(false)}>Keep it</button></div></> : <button type="button" className="btn small ghost" onClick={() => setSure(true)}><Icon n="trash" size={16} />Remove product</button>}</section>}
      </div></div>{error && <p className="error">{error}</p>}
    </form>
  )
}

export function SettingsView({ settings, staff, me }: { settings: Settings; staff: User[]; me: User }) {
  const { act, busy, note } = useAct()
  const [s, setS] = useState(settings)
  const [saved, setSaved] = useState(false)
  const set = (c: Partial<Settings>) => { setSaved(false); setS((x) => ({ ...x, ...c })) }
  const store = (k: keyof Settings['store'], label: string, more: object = {}) => <Field label={label} value={s.store[k]} onChange={(e) => set({ store: { ...s.store, [k]: e.target.value } })} {...more} />
  const at = <T,>(a: T[], i: number, c: Partial<T>) => a.map((x, k) => (k === i ? { ...x, ...c } : x))
  const drop = <T,>(a: T[], i: number) => a.filter((_, k) => k !== i)
  const del = (fn: () => void) => <button type="button" className="icon-btn" aria-label="Remove" onClick={fn}><Icon n="trash" size={18} /></button>
  return (
    <div>{note}
      <form className="settings" onSubmit={(e) => { e.preventDefault(); act('save', () => api.saveSettings({ ...s, devices: s.devices.map((d) => d.trim()).filter(Boolean) }), () => setSaved(true)) }}>
        <div className="admin-head"><h1>Settings</h1><button className="btn lime" disabled={busy === 'save'}>{saved ? <><Icon n="check" size={18} />Saved</> : 'Save settings'}</button></div>
        <section className="pane"><h2>Contact</h2><div className="two">{store('whatsapp', 'WhatsApp number', { hint: 'Turns on every WhatsApp button in the shop.', placeholder: '+961 71 123 456' })}{store('phone', 'Phone')}{store('email', 'Email', { type: 'email' })}{store('hours', 'Opening hours')}{store('address', 'Address')}{store('mapsUrl', 'Google Maps link')}{store('instagram', 'Instagram link')}{store('facebook', 'Facebook link')}{store('tiktok', 'TikTok link')}</div><Field label="Notice at the top of every page" value={s.announcement} maxLength={160} onChange={(e) => set({ announcement: e.target.value })} /></section>
        <section className="pane"><h2>Delivery</h2>{s.zones.map((z, i) => <div className="spec three" key={z.id}><input aria-label="Area" value={z.name} onChange={(e) => set({ zones: at(s.zones, i, { name: e.target.value }) })} /><input aria-label="Fee in dollars" type="number" min="0" step="0.5" placeholder="Agree with customer" value={z.fee == null ? '' : z.fee / 100} onChange={(e) => set({ zones: at(s.zones, i, { fee: e.target.value === '' ? null : cents(e.target.value) }) })} /><input aria-label="Time" placeholder="1 to 2 days" value={z.eta} onChange={(e) => set({ zones: at(s.zones, i, { eta: e.target.value }) })} />{del(() => set({ zones: drop(s.zones, i) }))}</div>)}<div className="actions"><button type="button" className="btn small ghost" onClick={() => set({ zones: [...s.zones, { id: 'z' + Date.now().toString(36), name: '', fee: null, eta: '' }] })}><Icon n="plus" size={16} />Add an area</button>{!s.zones.some((z) => z.id === 'pickup') && <button type="button" className="btn small ghost" onClick={() => set({ zones: [{ id: 'pickup', name: 'Pick up from the shop', fee: 0, eta: '' }, ...s.zones] })}>Add shop pick-up</button>}</div><Field label="Free delivery from, $ (0 is off)" type="number" min="0" value={s.freeOver / 100} onChange={(e) => set({ freeOver: cents(e.target.value || '0') })} /></section>
        <section className="pane"><h2>Payment</h2><label className="check"><input type="checkbox" checked={s.payments.cod} onChange={(e) => set({ payments: { ...s.payments, cod: e.target.checked } })} />Cash on delivery</label><label className="check"><input type="checkbox" checked={s.payments.whish} onChange={(e) => set({ payments: { ...s.payments, whish: e.target.checked } })} />Whish transfer, checked by you</label>{s.payments.whish && <Field label="Whish number" value={s.payments.whishNumber} onChange={(e) => set({ payments: { ...s.payments, whishNumber: e.target.value } })} />}</section>
        <section className="pane"><h2>Categories</h2>{s.categories.map((c, i) => <div className="spec" key={c.slug + i}><input aria-label="Category" value={c.name} onChange={(e) => set({ categories: at(s.categories, i, { name: e.target.value }) })} /><select aria-label="Drawing" value={c.art} onChange={(e) => set({ categories: at(s.categories, i, { art: e.target.value }) })}>{ART_KINDS.map((k) => <option key={k}>{k}</option>)}</select>{del(() => set({ categories: drop(s.categories, i) }))}</div>)}<AddCategory add={(name) => { const slug = slugify(name); if (slug && !s.categories.some((c) => c.slug === slug)) set({ categories: [...s.categories, { slug, name, art: 'case' }] }) }} /></section>
        <section className="pane"><h2>iPhone models</h2><Area label="One per line, newest first" rows={10} value={s.devices.join('\n')} onChange={(e) => set({ devices: e.target.value.split('\n') })} /></section>
        <section className="pane"><h2>Repairs</h2>{s.repairs.map((r, i) => <div className="spec three" key={i}><input aria-label="Repair" value={r.name} onChange={(e) => set({ repairs: at(s.repairs, i, { name: e.target.value }) })} /><input aria-label="Starting price in dollars" type="number" min="0" placeholder="From $" value={r.from == null ? '' : r.from / 100} onChange={(e) => set({ repairs: at(s.repairs, i, { from: e.target.value === '' ? null : cents(e.target.value) }) })} /><input aria-label="Time" placeholder="Same day" value={r.time} onChange={(e) => set({ repairs: at(s.repairs, i, { time: e.target.value }) })} />{del(() => set({ repairs: drop(s.repairs, i) }))}</div>)}<button type="button" className="btn small ghost" onClick={() => set({ repairs: [...s.repairs, { name: '', from: null, time: '' }] })}><Icon n="plus" size={16} />Add a repair</button></section>
        <section className="pane"><h2>Policies</h2>{(['warranty', 'returns', 'delivery'] as const).map((k) => <Area key={k} label={k[0].toUpperCase() + k.slice(1)} value={s.policies[k]} onChange={(e) => set({ policies: { ...s.policies, [k]: e.target.value } })} />)}</section>
        <section className="pane"><h2>Common questions</h2>{s.faq.map((f, i) => <div className="faq-edit" key={i}><input aria-label="Question" value={f.q} onChange={(e) => set({ faq: at(s.faq, i, { q: e.target.value }) })} />{del(() => set({ faq: drop(s.faq, i) }))}<textarea aria-label="Answer" rows={2} value={f.a} onChange={(e) => set({ faq: at(s.faq, i, { a: e.target.value }) })} /></div>)}<button type="button" className="btn small ghost" onClick={() => set({ faq: [...s.faq, { q: '', a: '' }] })}><Icon n="plus" size={16} />Add a question</button></section>
        <section className="pane"><h2>Ads</h2><Field label="Meta Pixel ID" value={s.pixelId} inputMode="numeric" hint="Counts product views, cart adds and orders from your Facebook and Instagram ads." onChange={(e) => set({ pixelId: e.target.value })} /></section>
      </form>
      {me.role === 'owner' && <section className="pane staff"><h2>Staff</h2><ul className="mini">{staff.map((u) => <li key={u.id}><div><b>{u.name}</b><small>{u.email}, {u.role}</small></div>{u.role === 'staff' && <button type="button" className="btn small ghost" onClick={() => act(u.id, () => api.removeStaff(u.id))}>Remove</button>}</li>)}</ul>
        <form className="form" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; const d = new FormData(f); act('staff', () => api.addStaff({ name: String(d.get('name')), email: String(d.get('email')), password: String(d.get('password')) }), () => f.reset()) }}><div className="two"><Field label="Name" name="name" required minLength={2} /><Field label="Email" name="email" type="email" required /><Field label="First password" name="password" type="password" minLength={10} hint="At least 10 characters." required autoComplete="new-password" /></div><button className="btn">Add staff</button></form></section>}
    </div>
  )
}

function AddCategory({ add }: { add: (name: string) => void }) {
  const [v, set] = useState('')
  const go = () => { if (v.trim()) { add(v.trim()); set('') } }
  return <div className="spec"><input aria-label="New category" placeholder="New category" value={v} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go() } }} /><button type="button" className="btn small ghost" onClick={go}>Add</button></div>
}
