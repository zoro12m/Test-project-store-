import { useSyncExternalStore } from 'react'
import { push, refresh, replace, route } from '../router'

const router = { push, replace, refresh, back: () => history.back(), forward: () => history.forward(), prefetch: () => {} }
export const useRouter = () => router
const useUrl = () => useSyncExternalStore(route.on, route.get).url
export const usePathname = () => useUrl().split('?')[0]
export const useSearchParams = () => new URLSearchParams(useUrl().split('?')[1])
