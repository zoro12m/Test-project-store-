import 'server-only'
import type { Pool } from 'pg'

type Row = Record<string, any>
export type Query = (text: string, params?: unknown[]) => Promise<Row[]>
type Db = { q: Query; tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T> }

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL
  if (url) {
    const pg = await import('pg')
    const { sslFor } = await import('./ssl')
    const pool: Pool = new pg.default.Pool({ ...sslFor(url), max: Number(process.env.DATABASE_POOL ?? 5) })
    pool.on('error', (e) => console.error('idle database connection failed', e.message))
    return {
      q: async (t, p) => (await pool.query(t, p)).rows,
      tx: async (fn) => {
        const c = await pool.connect()
        try {
          await c.query('begin')
          const out = await fn(async (t, p) => (await c.query(t, p)).rows)
          await c.query('commit')
          return out
        } catch (e) {
          await c.query('rollback').catch(() => {})
          throw e
        } finally {
          c.release()
        }
      },
    }
  }

  // Orders kept only in memory would vanish, so a live site must have a real database.
  if (process.env.NODE_ENV === 'production' && process.env.SAMPLE_SHOP !== '1')
    throw new Error('DATABASE_URL is not set. See README.md, "Put it online".')

  const { PGlite } = await import('@electric-sql/pglite')
  const { readFile } = await import('node:fs/promises')
  const { join } = await import('node:path')
  const { fillSample } = await import('./sample')
  const db = new PGlite()
  await db.exec(await readFile(join(process.cwd(), 'db/schema.sql'), 'utf8'))
  const q: Query = async (t, p) => (await db.query<Row>(t, p as any[])).rows
  await fillSample(q)
  return { q, tx: (fn) => db.transaction((t) => fn(async (s, p) => (await t.query<Row>(s, p as any[])).rows)) as Promise<any> }
}

const g = globalThis as unknown as { __db?: Promise<Db> }
export const db = () => (g.__db ??= connect().catch((e) => { g.__db = undefined; throw e }))
export const q: Query = async (t, p) => (await db()).q(t, p)
