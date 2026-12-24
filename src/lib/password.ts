import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const N = 32768
const derive = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(pw.normalize('NFKC'), salt, 32, { N, r: 8, p: 1, maxmem: 96 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))))

export async function hashPassword(pw: string) {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('base64')}$${(await derive(pw, salt)).toString('base64')}`
}

/** Pass null when no account matched: the work is still done, so timing does not reveal who has an account. */
export async function checkPassword(pw: string, stored: string | null) {
  const [, salt, key] = (stored ?? `scrypt$${'A'.repeat(22)}==$${'A'.repeat(43)}=`).split('$')
  const got = await derive(pw, Buffer.from(salt, 'base64'))
  return timingSafeEqual(got, Buffer.from(key, 'base64')) && stored !== null
}
