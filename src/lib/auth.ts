import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { cache } from 'react'
import { q } from './db'
import type { User } from './types'

const COOKIE = 'iw_session'
const DAYS = 30
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [u] = await q(
    `select u.id, u.email, u.name, u.phone, u.role from store.sessions s join store.users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`,
    [sha(token)],
  )
  return (u as User) ?? null
})

export async function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url')
  await q(`delete from store.sessions where expires_at < now()`)
  await q(`insert into store.sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [sha(token), userId, DAYS])
  ;(await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' && process.env.SAMPLE_SHOP !== '1', path: '/', maxAge: DAYS * 86400 })
}

export async function endSession() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await q(`delete from store.sessions where token_hash = $1`, [sha(token)])
  jar.delete(COOKIE)
}

export const isStaff = (u: User | null) => u?.role === 'staff' || u?.role === 'owner'

/** Every staff action calls this first. Hiding a button is not protection. */
export async function requireStaff(ownerOnly = false) {
  const u = await currentUser()
  if (!u || !isStaff(u) || (ownerOnly && u.role !== 'owner')) throw new Error('Not allowed')
  return u
}

export async function clientIp() {
  const h = await headers()
  return h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
}

/** True while under the limit. Counts this call. */
export async function allow(key: string, max: number, minutes: number) {
  const k = sha(key)
  await q(`delete from store.attempts where at < now() - interval '1 day'`)
  await q(`insert into store.attempts (key) values ($1)`, [k])
  const [r] = await q(`select count(*)::int as n from store.attempts where key = $1 and at > now() - make_interval(mins => $2)`, [k, minutes])
  return r.n <= max
}
