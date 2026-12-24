/** Encrypts every remote connection. Set DATABASE_CA to also check the server's certificate. */
export function sslFor(url: string) {
  const u = new URL(url)
  u.searchParams.delete('sslmode')
  const local = ['localhost', '127.0.0.1', '[::1]', ''].includes(u.hostname)
  const ca = process.env.DATABASE_CA?.replace(/\\n/g, '\n')
  return { connectionString: u.toString(), ssl: local ? false : ca ? { ca } : { rejectUnauthorized: false } }
}
