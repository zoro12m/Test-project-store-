import { Pixel } from '@/components/Pixel'
import { Shell } from '@/components/Shell'
import { getSettings } from '@/lib/store'

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { store, announcement, categories, pixelId } = await getSettings()
  return <><Shell settings={{ store, announcement, categories }}>{children}</Shell>{pixelId && <Pixel id={pixelId} />}</>
}
