import type { AnchorHTMLAttributes } from 'react'
import { push, replace, toHash } from '../router'

export default function Link({ href, onClick, replace: swap, scroll, prefetch: _p, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; replace?: boolean; scroll?: boolean; prefetch?: boolean }) {
  return <a {...rest} href={'#' + toHash(href.startsWith('/') ? href : '/' + href)} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey) return; e.preventDefault(); (swap ? replace : push)(href, { scroll }) }} />
}
