export const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 ? 2 : 0 })

export const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Beirut' })

export const dayTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Beirut' })

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

/** Returns +E.164, or null. Local Lebanese numbers (03 123 456, 71 123 456) get +961. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, '')
  if (d.startsWith('00')) d = '+' + d.slice(2)
  if (d.startsWith('+') && !d.startsWith('+961')) return /^\+[1-9]\d{7,14}$/.test(d) ? d : null
  if (d.startsWith('+')) d = d.slice(1)
  // 9613xxxxxx is a full number too, so only strip the prefix when what is left is long enough.
  if (d.startsWith('961') && d.length >= 10) d = d.slice(3)
  // 71 123 45 is a mobile number with a digit missing. The same digits with 0 or 961 in front are a landline.
  else if (/^[78]\d{6}$/.test(d)) return null
  d = d.replace(/^0/, '')
  return /^(?:[13-9]\d{6}|(?:7[01689]|81)\d{6})$/.test(d) ? '+961' + d : null
}

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
