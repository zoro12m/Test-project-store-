import { readOrders } from '@/lib/store'
import { OrdersView } from '@/views/Admin'
import { staffPage } from '../guard'

export default async function Page() { await staffPage(); return <OrdersView orders={await readOrders('true', [], 500)} /> }
