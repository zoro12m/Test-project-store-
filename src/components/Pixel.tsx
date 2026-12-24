'use client'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** Meta Pixel. Order pages carry a private key in their address, so they are never reported. */
export function Pixel({ id }: { id: string }) {
  const path = usePathname()
  useEffect(() => {
    if (path.startsWith('/order')) return
    const w = window as any
    if (!w.fbq) {
      const n: any = (w.fbq = function (...a: unknown[]) { n.callMethod ? n.callMethod(...a) : n.queue.push(a) })
      w._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; n.disablePushState = true
      const s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.append(s)
      w.fbq('init', id)
    }
    w.fbq('track', 'PageView')
  }, [path, id])
  return null
}
