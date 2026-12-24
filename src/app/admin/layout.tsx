import { redirect } from 'next/navigation'
import { currentUser, isStaff } from '@/lib/auth'
import { q } from '@/lib/db'
import { AdminShell } from '@/views/Admin'

export const metadata = { title: 'Dashboard', robots: { index: false } }
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  if (!isStaff(user)) redirect('/account')
  const [n] = await q(`select (select count(*)::int from store.orders where status = 'new') as orders, (select count(*)::int from store.requests where status = 'new') as requests, (select count(*)::int from store.reviews where status = 'pending') as reviews`)
  return <AdminShell user={user!} badge={n as Record<string, number>}>{children}</AdminShell>
}
