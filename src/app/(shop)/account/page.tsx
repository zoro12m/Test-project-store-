import { currentUser } from '@/lib/auth'
import { SAMPLE_OWNER } from '@/lib/sample'
import { readOrders } from '@/lib/store'
import { AccountView, SignView } from '@/views/Pages'

export const metadata = { title: 'Your account', robots: { index: false } }
export default async function Page() {
  const user = await currentUser()
  if (!user) return <SignView hint={process.env.DATABASE_URL ? undefined : SAMPLE_OWNER} />
  return <AccountView user={user} orders={await readOrders('user_id = $1', [user.id], 50)} />
}
