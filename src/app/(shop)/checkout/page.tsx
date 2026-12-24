import { currentUser } from '@/lib/auth'
import { getSettings } from '@/lib/store'
import { CheckoutView } from '@/views/Checkout'

export const metadata = { title: 'Checkout', robots: { index: false } }
export default async function Page() {
  const [{ zones, payments, freeOver }, user] = await Promise.all([getSettings(), currentUser()])
  return <CheckoutView settings={{ zones, payments, freeOver }} user={user} />
}
