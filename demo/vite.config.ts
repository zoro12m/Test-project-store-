import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  root: at('.'),
  base: './',
  publicDir: at('../public'),
  resolve: { alias: [
    { find: 'next/link', replacement: at('./shims/link.tsx') }, { find: 'next/navigation', replacement: at('./shims/navigation.ts') },
    { find: /^@\/actions\/(shop|admin)$/, replacement: at('./store.ts') }, { find: '@', replacement: at('../src') },
  ] },
  // The preview is not served from the root of a domain, so its pictures need relative addresses.
  plugins: [{ name: 'relative-pictures', enforce: 'pre', transform: (code, id) => (id.includes('/src/') && id.endsWith('.tsx') ? code.replaceAll('"/brand/', '"./brand/') : undefined) }, react()],
  build: { outDir: at('./dist'), emptyOutDir: true, chunkSizeWarningLimit: 1500 },
})
