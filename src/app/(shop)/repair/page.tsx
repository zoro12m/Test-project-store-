import { getSettings } from '@/lib/store'
import { RepairView } from '@/views/Pages'

export const metadata = { title: 'iPhone repair', description: 'Cracked screen, weak battery or broken glass. Ask for a repair price in Lebanon.' }
export default async function Page({ searchParams }: { searchParams: Promise<{ what?: string | string[] }> }) {
  const { what } = await searchParams
  return <RepairView settings={await getSettings()} what={typeof what === 'string' ? what : undefined} />
}
