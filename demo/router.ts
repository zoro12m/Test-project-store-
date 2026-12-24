import { startTransition } from 'react'

// The preview page can only keep a plain #name in its address, so the path becomes the name and the
// query stays in memory. A name opened cold (a shared link) finds its page again without the query.
const TOP = ['shop', 'deals', 'checkout', 'track', 'repair', 'trade-in', 'help', 'saved', 'compare', 'finder', 'account', 'admin']
const seen = new Map<string, string>()
const code = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36) }

export function toHash(url: string) {
  const [path, query] = url.split('#')[0].split('?')
  const name = (path.slice(1).replace(/[^\w-]+/g, '-') || 'home') + (query ? `-x${code(query)}` : '')
  seen.set(name, url)
  return name
}
function fromHash(raw: string) {
  const name = raw.replace(/^#/, '')
  if (!name || name === 'home') return '/'
  const known = seen.get(name)
  if (known) return known
  const bare = name.replace(/-x[0-9a-z]+$/, '')
  if (TOP.includes(bare)) return '/' + bare
  const deep = bare.match(/^(product|order|admin-products|admin)-(.+)$/)
  return deep ? `/${deep[1].replace('-', '/')}/${deep[2]}` : '/' + bare
}

let url = fromHash(location.hash)
let version = 0
let snap = { url, version }
const subs = new Set<() => void>()
const emit = () => { snap = { url, version }; startTransition(() => subs.forEach((f) => f())) }
export const route = { get: () => snap, on: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } } }

let scroll = true
addEventListener('hashchange', () => { url = fromHash(location.hash); emit(); if (scroll) scrollTo(0, 0); scroll = true })
function go(to: string, replace: boolean, keep: boolean) {
  if (!to.startsWith('/')) to = url.split('?')[0] + to
  const name = toHash(to)
  if ('#' + name === location.hash) { url = to; return emit() }
  scroll = !keep
  if (replace) location.replace('#' + name)
  else location.hash = name
}
export const push = (to: string, o?: { scroll?: boolean }) => go(to, false, o?.scroll === false)
export const replace = (to: string, o?: { scroll?: boolean }) => go(to, true, o?.scroll === false)
export const refresh = () => { version++; emit() }
