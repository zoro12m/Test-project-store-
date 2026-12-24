import { notFound } from 'next/navigation'
import { getSettings, readOrders } from '@/lib/store'
import { OrderView } from '@/views/Order'

export const metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' as const }
export default async function Page({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ key?: string | string[]; new?: string }> }) {
  const { number } = await params
  const s = await searchParams
  // The key is what makes the receipt private. The number alone opens nothing.
  const [order] = typeof s.key === 'string' ? await readOrders('number = $1 and key = $2', [number, s.key], 1) : []
  if (!order) notFound()
  return <OrderView order={order} settings={await getSettings()} fresh={s.new === '1' && order.status === 'new'} />
}
