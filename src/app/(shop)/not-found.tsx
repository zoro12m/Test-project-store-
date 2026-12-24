import Link from 'next/link'
import { Art } from '@/components/Art'

export default function NotFound() {
  return <div className="empty page"><div className="empty-world"><Art kind="phone-dual" color="#a3b08c" /></div><h1>This page is not here</h1><p>The link may be old, or the product is no longer sold.</p><Link className="btn" href="/shop">Open the shop</Link></div>
}
