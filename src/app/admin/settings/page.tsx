import { q } from '@/lib/db'
import { getSettings } from '@/lib/store'
import type { User } from '@/lib/types'
import { SettingsView } from '@/views/AdminEdit'
import { staffPage } from '../guard'

export default async function Page() {
  const me = await staffPage()
  const staff = me.role === 'owner' ? ((await q(`select id, email, name, phone, role from store.users where role <> 'customer' order by role, name`)) as User[]) : []
  return <SettingsView settings={await getSettings()} staff={staff} me={me} />
}
