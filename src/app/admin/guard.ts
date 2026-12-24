import 'server-only'
import { redirect } from 'next/navigation'
import { currentUser, isStaff } from '@/lib/auth'

/** Layouts are not re-run on every navigation, so each dashboard page checks for itself. */
export async function staffPage() {
  const u = await currentUser()
  if (!u || !isStaff(u)) redirect('/account')
  return u
}
