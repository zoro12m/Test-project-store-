import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return { name: 'iPhone World', short_name: 'iPhone World', start_url: '/', display: 'standalone', background_color: '#1b1d1c', theme_color: '#1b1d1c', icons: [{ src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' }] }
}
