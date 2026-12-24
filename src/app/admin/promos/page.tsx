import { q } from '@/lib/db'
import { toPromo } from '@/lib/store'
import { PromosView } from '@/views/Admin'
import { staffPage } from '../guard'

export default async function Page() { await staffPage(); return <PromosView promos={(await q(`select * from store.promos order by code`)).map(toPromo)} /> }
