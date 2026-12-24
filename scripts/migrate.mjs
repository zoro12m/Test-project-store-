// Creates or updates the tables, then the first owner account. Runs before every build.
import { readFile } from 'node:fs/promises'
import pg from 'pg'
import { sslFor } from '../src/lib/ssl.ts'
import { insertOwner, insertProducts, insertSettings } from '../src/lib/sample.ts'

const { DATABASE_URL, OWNER_EMAIL, OWNER_PASSWORD, SAMPLE_PRODUCTS } = process.env
if (!DATABASE_URL) {
  console.log('DATABASE_URL is not set, so no database was changed.')
  process.exit(0)
}
const client = new pg.Client(sslFor(DATABASE_URL))
await client.connect()
const q = async (t, p) => (await client.query(t, p)).rows
try {
  await client.query('begin')
  await client.query('select pg_advisory_xact_lock(7401001)')
  await client.query(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  await insertSettings(q, false)
  if (SAMPLE_PRODUCTS === '1' && !(await q('select 1 from store.products limit 1')).length) {
    await insertProducts(q)
    console.log('Added the sample products.')
  }
  if (!(await q(`select 1 from store.users where role = 'owner' limit 1`)).length) {
    if (OWNER_EMAIL && OWNER_PASSWORD?.length >= 10) {
      await insertOwner(q, OWNER_EMAIL, OWNER_PASSWORD)
      console.log('Created the owner account.')
    } else console.warn('No owner account yet. Set OWNER_EMAIL and OWNER_PASSWORD (10 characters or more), then build again.')
  }
  await client.query('commit')
  console.log('Database is up to date.')
} catch (e) {
  await client.query('rollback')
  throw e
} finally {
  await client.end()
}
