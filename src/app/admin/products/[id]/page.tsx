import { notFound } from 'next/navigation'
import { freshProducts, getSettings } from '@/lib/store'
import { ProductEdit } from '@/views/AdminEdit'
import { staffPage } from '../../guard'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await staffPage()
  const { id } = await params
  const product = id === 'new' ? null : (await freshProducts()).find((p) => p.id === id)
  if (product === undefined) notFound()
  return <ProductEdit key={id} product={product} settings={await getSettings()} />
}
