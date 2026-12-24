import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { Art } from '@/components/Art'
import { fromPrice } from '@/lib/catalog'
import { money } from '@/lib/format'
import { q } from '@/lib/db'
import { allProducts } from '@/lib/store'

const size = { width: 1200, height: 630 }

/** The picture WhatsApp, Facebook and Google show next to a product link. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = (await allProducts()).find((x) => x.slug === slug && x.published)
  const mark = `data:image/png;base64,${(await readFile(join(process.cwd(), 'public/brand/wordmark-on-dark.png'))).toString('base64')}`
  // Uploaded photos are WebP, which the image writer cannot read, so they become PNG first.
  let photo = ''
  const id = p?.images[0]?.url.match(/^\/media\/([0-9a-f-]{36})$/)?.[1]
  if (id) {
    const [m] = await q(`select bytes from store.media where id = $1`, [id])
    if (m) photo = `data:image/png;base64,${(await sharp(Buffer.from(m.bytes)).resize(480, 480, { fit: 'inside' }).png().toBuffer()).toString('base64')}`
  }
  if (p && !photo) {
    const { renderToStaticMarkup } = await import('react-dom/server')
    const svg = renderToStaticMarkup(<Art kind={p.art} color={p.variants[0]?.hex} />).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" ')
    photo = `data:image/png;base64,${(await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64')}`
  }
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#1b1d1c', color: '#fff', position: 'relative' }}>
      <div style={{ position: 'absolute', right: -120, top: -60, width: 760, height: 760, borderRadius: 999, background: '#b5d33d', display: 'flex' }} />
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, width: 720 }}>
        <img src={mark} width={270} height={90} />
        <div style={{ display: 'flex', flexDirection: 'column' }}><div style={{ fontSize: 68, lineHeight: 1.05, letterSpacing: -2 }}>{p?.name ?? 'iPhone World'}</div>{p && p.mode !== 'ask' && <div style={{ fontSize: 46, color: '#b5d33d', marginTop: 20 }}>{`${p.variants.length > 1 ? 'From ' : ''}${money(fromPrice(p))}`}</div>}</div>
      </div>
      {photo && <img src={photo} width={480} height={480} style={{ position: 'absolute', right: 40, top: 75, objectFit: 'contain' }} />}
    </div>, { ...size, headers: { 'cache-control': 'public, max-age=3600' } })
}
