import { staffPage } from './guard'
import { freshProducts, readOrders, readRequests, readReviews } from '@/lib/store'
import { OverviewView } from '@/views/Admin'

export default async function Page() {
  await staffPage()
  const [orders, products, requests, reviews] = await Promise.all([readOrders(`created_at > now() - interval '31 days' or status = 'new'`, [], 2000), freshProducts(), readRequests(), readReviews(`r.status = 'pending'`)])
  return <OverviewView orders={orders} products={products} requests={requests} reviews={reviews} />
}
