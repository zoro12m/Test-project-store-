import { getSettings } from '@/lib/store'
import { HelpView } from '@/views/Pages'

export const metadata = { title: 'Delivery, warranty and contact', description: 'Delivery areas and fees, warranty, returns and how to reach iPhone World.' }
export default async function Page() { return <HelpView settings={await getSettings()} /> }
