import { readRequests } from '@/lib/store'
import { RequestsView } from '@/views/Admin'
import { staffPage } from '../guard'

export default async function Page() { await staffPage(); return <RequestsView requests={await readRequests()} /> }
