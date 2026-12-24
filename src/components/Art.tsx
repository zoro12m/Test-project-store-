import { useId, type ReactNode } from 'react'

/**
 * Drawings that stand in for products until a photo is uploaded.
 * Every one shares a 240 x 240 box, light from the top left, and a contact shadow at y = 222.
 */
type P = { color?: string; className?: string; title?: string }

function Frame({ children, className, title, shadow = 62, id }: P & { children: ReactNode; shadow?: number; id: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".38" stopColor="#fff" stopOpacity=".05" />
          <stop offset=".62" stopColor="#000" stopOpacity=".03" /><stop offset="1" stopColor="#000" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".12" stopColor="#fff" stopOpacity="0" /><stop offset=".85" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".32" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#3b403c" /><stop offset="1" stopColor="#121412" /></linearGradient>
        <radialGradient id={`${id}l`} cx=".35" cy=".3"><stop offset="0" stopColor="#7f93a8" /><stop offset=".3" stopColor="#2a3340" /><stop offset=".75" stopColor="#0b0d10" /><stop offset="1" stopColor="#000" /></radialGradient>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#000" stopOpacity=".34" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      {shadow > 0 && <ellipse cx="120" cy="223" rx={shadow} ry="8" fill={`url(#${id}g)`} />}
      {children}
    </svg>
  )
}

const Lens = ({ id, x, y, r = 10 }: { id: string; x: number; y: number; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#15171a" /><circle cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1" />
    <circle cx={x} cy={y} r={r * 0.68} fill={`url(#${id}l)`} /><circle cx={x - r * 0.24} cy={y - r * 0.28} r={r * 0.14} fill="#fff" opacity=".85" />
  </g>
)

/** The back of a phone in its own 104 x 212 box. */
export function PhoneBack({ id, color = '#2b2d2f', cam = 'pro' }: { id: string; color?: string; cam?: string }) {
  return (
    <g>
      <rect x="0" y="0" width="104" height="212" rx="21" fill={color} />
      <rect x="0" y="0" width="104" height="212" rx="21" fill={`url(#${id}h)`} />
      <rect x="2.5" y="2.5" width="99" height="207" rx="18.5" fill={color} />
      <rect x="2.5" y="2.5" width="99" height="207" rx="18.5" fill={`url(#${id}b)`} />
      {cam === 'pro' && (<g>
        <rect x="6" y="8" width="92" height="47" rx="16" fill={color} /><rect x="6" y="8" width="92" height="47" rx="16" fill={`url(#${id}b)`} opacity=".8" /><rect x="6" y="8" width="92" height="47" rx="16" fill="none" stroke="#fff" strokeOpacity=".28" />
        <Lens id={id} x={21} y={20.5} r={9.5} /><Lens id={id} x={21} y={42.5} r={9.5} /><Lens id={id} x={42} y={31.5} r={9.5} />
        <circle cx="85" cy="20" r="4" fill="#fffbe9" /><circle cx="85" cy="42" r="3.4" fill="#141517" /><circle cx="85" cy="31.5" r="1.3" fill="#141517" />
        <rect x="19" y="76" width="66" height="108" rx="14" fill="#fff" opacity=".07" />
      </g>)}
      {cam === 'dual' && (<g>
        <rect x="8" y="9" width="28" height="55" rx="14" fill="#fff" opacity=".16" /><rect x="8" y="9" width="28" height="55" rx="14" fill="none" stroke="#fff" strokeOpacity=".4" />
        <Lens id={id} x={22} y={23} r={10.5} /><Lens id={id} x={22} y={49.5} r={10.5} /><circle cx="46" cy="36" r="4" fill="#fffbe9" />
      </g>)}
      {cam === 'trio' && (<g>
        <rect x="8" y="9" width="54" height="54" rx="15" fill="#fff" opacity=".14" /><rect x="8" y="9" width="54" height="54" rx="15" fill="none" stroke="#fff" strokeOpacity=".35" />
        <Lens id={id} x={22.5} y={23} r={10} /><Lens id={id} x={22.5} y={48.5} r={10} /><Lens id={id} x={47} y={36} r={10} /><circle cx="47" cy="17.5" r="3.4" fill="#fffbe9" />
      </g>)}
      {cam === 'air' && (<g>
        <rect x="6" y="9" width="92" height="28" rx="14" fill={color} /><rect x="6" y="9" width="92" height="28" rx="14" fill={`url(#${id}b)`} /><rect x="6" y="9" width="92" height="28" rx="14" fill="none" stroke="#fff" strokeOpacity=".4" />
        <Lens id={id} x={22} y={23} r={10.5} /><circle cx="84" cy="23" r="4" fill="#fffbe9" />
      </g>)}
    </g>
  )
}

/** The front, showing the shop's own arcs as wallpaper. */
export function PhoneFront({ id, color = '#2b2d2f', cracked = false }: { id: string; color?: string; cracked?: boolean }) {
  return (
    <g>
      <rect width="104" height="212" rx="21" fill={color} /><rect width="104" height="212" rx="21" fill={`url(#${id}h)`} />
      <rect x="2.4" y="2.4" width="99.2" height="207.2" rx="18.8" fill="#070808" />
      <clipPath id={`${id}c`}><rect x="5" y="5" width="94" height="202" rx="16.5" /></clipPath>
      <g clipPath={`url(#${id}c)`}>
        <rect x="5" y="5" width="94" height="202" fill={`url(#${id}s)`} />
        <path d="M5 150C40 60 76 38 99 34V207H5Z" fill="#b5d33d" /><path d="M5 178C44 100 78 76 99 70V207H5Z" fill="#dbe88f" /><path d="M5 207C48 140 80 116 99 108V207Z" fill="#f7f9ec" />
        <path d="M5 5H62L20 207H5Z" fill="#fff" opacity=".07" />
        {cracked && <g fill="none" stroke="#fff" strokeWidth=".9" opacity=".95"><path d="M70 62 30 24M70 62 98 30M70 62 100 80M70 62 84 118 72 160 88 206M70 62 44 92 5 100M44 92 34 140 6 168M34 140 58 170 52 206M84 118 100 128M58 170 72 160M54 48 48 6M44 92 20 60 5 58" /><path d="M62 54 78 53 82 68 74 76 60 72Z" fill="#fff" fillOpacity=".25" /></g>}
      </g>
      <rect x="37" y="11" width="30" height="8.5" rx="4.25" fill="#000" />
    </g>
  )
}

const CAMS: Record<string, string> = { 'phone-pro': 'pro', 'phone-dual': 'dual', 'phone-air': 'air', 'phone-trio': 'trio' }

export function Art({ kind, color = '#e9eaeb', className, title }: P & { kind: string }) {
  const id = 'a' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const f = (children: ReactNode, shadow?: number) => <Frame id={id} className={className} title={title} shadow={shadow}>{children}</Frame>
  const fill = (el: 'b' | 'h' | 's' | 'l') => `url(#${id}${el})`

  if (CAMS[kind])
    return f(<><g transform="translate(108 10) rotate(7 52 106) scale(.94)"><PhoneFront id={id} color={color} /></g><g transform="translate(36 8) rotate(-5 52 106)"><PhoneBack id={id} color={color} cam={CAMS[kind]} /></g></>, 84)

  switch (kind) {
    case 'phone-duo':
      return f(<g transform="translate(38 28)">
        <path d="M0 20a18 18 0 0 1 18-18L82 10V184L18 190A18 18 0 0 1 0 172Z" fill="#3a3d3f" /><path d="M164 20a18 18 0 0 0-18-18L82 10V184l64 6a18 18 0 0 0 18-18Z" fill="#4a4d50" />
        <path d="M5 21A14 14 0 0 1 19 7l63 7v166l-63 5A14 14 0 0 1 5 171Z" fill="#b5d33d" /><path d="M159 21a14 14 0 0 0-14-14l-63 7v166l63 5a14 14 0 0 0 14-14Z" fill="#c9df63" />
        <path d="M5 140C40 84 66 66 82 60v120l-63 5A14 14 0 0 1 5 171Z" fill="#f7f9ec" /><path d="M82 60c24-9 50-12 77-12v123a14 14 0 0 1-14 14l-63-5Z" fill="#fff" opacity=".85" />
        <path d="M76 13.500 82 14V180l-6 .5Z" fill="#000" opacity=".16" /><path d="M82 14l6-.6V180.500L82 180Z" fill="#fff" opacity=".35" />
      </g>, 88)
    case 'case':
    case 'case-clear': {
      const clear = kind === 'case-clear'
      const c = clear ? '#f4f7f7' : color
      return f(<g transform="translate(64 6) rotate(-4 56 108)">
        <rect width="112" height="218" rx="25" fill={c} fillOpacity={clear ? 0.5 : 1} stroke={clear ? '#9fabab' : 'none'} strokeOpacity=".8" strokeWidth="1.5" />
        <rect width="112" height="218" rx="25" fill={fill('h')} opacity={clear ? 0.55 : 1} />
        <rect x="4" y="4" width="104" height="210" rx="21" fill={c} fillOpacity={clear ? 0.35 : 1} /><rect x="4" y="4" width="104" height="210" rx="21" fill={fill('b')} opacity={clear ? 0.7 : 0.9} />
        <rect x="9" y="10" width="94" height="50" rx="17" fill={clear ? '#aab5b5' : '#0f1112'} fillOpacity={clear ? 0.35 : 0.88} stroke="#fff" strokeOpacity=".35" />
        <circle cx="56" cy="124" r="31" fill="none" stroke={clear ? '#fff' : '#000'} strokeOpacity={clear ? 1 : 0.13} strokeWidth="7" /><circle cx="56" cy="124" r="31" fill="none" stroke={clear ? '#96a3a3' : '#fff'} strokeOpacity={clear ? 0.6 : 0.16} strokeWidth="1" />
        <rect x="53.500" y="166" width="5" height="19" rx="2.500" fill={clear ? '#fff' : '#000'} fillOpacity={clear ? 1 : 0.13} stroke={clear ? '#96a3a3' : 'none'} strokeOpacity=".6" />
        {clear && <path d="M20 4H58L22 214H18A14 14 0 0 1 4 200V60Z" fill="#fff" opacity=".45" />}
      </g>)
    }
    case 'glass':
    case 'glass-dark': {
      const dark = kind === 'glass-dark'
      return f(<g>
        <g transform="translate(92 14) rotate(9 52 104)"><rect width="100" height="204" rx="18" fill={dark ? '#3a4044' : '#dfeaec'} fillOpacity=".75" stroke="#fff" strokeOpacity=".9" /></g>
        <g transform="translate(46 12) rotate(-6 52 104)"><rect width="102" height="206" rx="18" fill={dark ? '#23282b' : '#eef6f7'} fillOpacity={dark ? 0.88 : 0.72} stroke={dark ? '#8a979c' : '#a9bcc0'} strokeWidth="1.300" />
          <path d="M18 0H66L22 206H18A18 18 0 0 1 0 188V60Z" fill="#fff" opacity={dark ? 0.16 : 0.75} /><path d="M80 0h12L52 206H40Z" fill="#fff" opacity={dark ? 0.1 : 0.55} /><rect x="37" y="9" width="29" height="8" rx="4" fill={dark ? '#0e1011' : '#c5d4d7'} /></g>
      </g>, 74)
    }
    case 'lens':
      return f(<g>{[[84, 88], [84, 158], [154, 123]].map(([x, y], i) => <g key={i}><ellipse cx={x + 3} cy={y + 6} rx="33" ry="33" fill="#000" opacity=".16" /><circle cx={x} cy={y} r="32" fill={color} /><circle cx={x} cy={y} r="32" fill={fill('b')} /><circle cx={x} cy={y} r="25" fill="#f2f8f9" fillOpacity=".85" stroke="#000" strokeOpacity=".2" /><path d={`M${x - 20} ${y + 6}A21 21 0 0 1 ${x + 4} ${y - 20}L${x - 6} ${y + 18}Z`} fill="#fff" /></g>)}</g>, 0)
    case 'brick':
      return f(<g transform="translate(62 38)">
        <rect x="24" y="-18" width="9" height="30" rx="2.500" fill="#b9bdbf" /><rect x="70" y="-18" width="9" height="30" rx="2.500" fill="#b9bdbf" /><rect x="24" y="-18" width="3" height="30" fill="#fff" opacity=".7" /><rect x="70" y="-18" width="3" height="30" fill="#fff" opacity=".7" />
        <path d="M0 26A22 22 0 0 1 22 4H82a22 22 0 0 1 22 22V160a22 22 0 0 1-22 22H22A22 22 0 0 1 0 160Z" fill={color} /><path d="M0 26A22 22 0 0 1 22 4H82a22 22 0 0 1 22 22V160a22 22 0 0 1-22 22H22A22 22 0 0 1 0 160Z" fill={fill('b')} />
        <path d="M104 26l16 10V150l-16 10Z" fill={color} /><path d="M104 26l16 10V150l-16 10Z" fill="#000" opacity=".2" /><rect x="34" y="122" width="36" height="13" rx="6.500" fill="#0d0e0f" /><rect x="40" y="126.500" width="24" height="4" rx="2" fill="#6b7073" />
      </g>)
    case 'puck':
      return f(<g>
        <path d="M120 178C122 214 60 214 46 190S70 150 40 148" fill="none" stroke="#c9cdce" strokeWidth="8" strokeLinecap="round" /><path d="M120 178C122 214 60 214 46 190S70 150 40 148" fill="none" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" />
        <circle cx="127" cy="100" r="73" fill="#a8adaf" /><circle cx="124" cy="97" r="73" fill="#d9dcdd" /><circle cx="124" cy="97" r="73" fill={fill('h')} /><circle cx="124" cy="97" r="66" fill="#fdfdfd" /><circle cx="124" cy="97" r="66" fill={fill('b')} opacity=".45" /><circle cx="124" cy="97" r="42" fill="none" stroke="#000" strokeOpacity=".06" strokeWidth="6" />
      </g>)
    case 'stand':
      return f(<g>
        <path d="M44 204H196a10 10 0 0 0 0-20H44a10 10 0 0 0 0 20Z" fill={color} /><path d="M44 204H196a10 10 0 0 0 0-20H44a10 10 0 0 0 0 20Z" fill={fill('b')} />
        <path d="M84 186 94 90h14l-6 96Z" fill={color} /><path d="M84 186 94 90h14l-6 96Z" fill="#000" opacity=".25" />
        <g transform="translate(62 14) rotate(-8 40 80) scale(.8)"><PhoneBack id={id} color="#a9c3d1" cam="pro" /></g>
        <path d="M168 186V120h10v66Z" fill={color} /><rect x="152" y="92" width="42" height="48" rx="13" fill="#161819" /><rect x="156" y="96" width="34" height="40" rx="10" fill="#b5d33d" /><path d="M158 78h30l3 15h-36ZM155 139h36l-3 16h-30Z" fill="#4b4e50" />
        <rect x="116" y="164" width="38" height="24" rx="11" fill="#fff" stroke="#000" strokeOpacity=".12" /><path d="M116 174h38" stroke="#000" strokeOpacity=".15" />
      </g>, 90)
    case 'cable':
      return f(<g fill="none" strokeLinecap="round">
        {[54, 43, 32].map((r, i) => <g key={r}><ellipse cx="120" cy={122 + i * 1.5} rx={r + 22} ry={r + 14} stroke="#000" strokeOpacity=".25" strokeWidth="10" /><ellipse cx="120" cy={120 + i * 1.5} rx={r + 22} ry={r + 14} stroke={color} strokeWidth="9" /><ellipse cx="119" cy={118.500 + i * 1.5} rx={r + 22} ry={r + 14} stroke="#fff" strokeOpacity=".28" strokeWidth="2" strokeDasharray="3 4" /></g>)}
        <path d="M188 146C206 160 206 184 190 196" stroke={color} strokeWidth="9" /><path d="M54 98C38 84 40 60 54 48" stroke={color} strokeWidth="9" />
        <g transform="translate(176 188) rotate(38)"><rect x="-10" y="0" width="22" height="30" rx="5" fill="#2b2d2f" /><rect x="-5" y="30" width="12" height="11" rx="3" fill="#c9cdce" /></g>
        <g transform="translate(66 50) rotate(208)"><rect x="-6" y="-2" width="22" height="30" rx="5" fill="#2b2d2f" /><rect x="-1" y="28" width="12" height="11" rx="3" fill="#c9cdce" /></g>
        <rect x="103" y="58" width="34" height="13" rx="4" fill="#2b2d2f" />
      </g>, 78)
    case 'bank':
      return f(<g transform="translate(66 22)">
        <rect x="6" y="4" width="108" height="196" rx="24" fill="#000" opacity=".22" /><rect width="108" height="196" rx="24" fill={color} /><rect width="108" height="196" rx="24" fill={fill('h')} /><rect x="3" y="3" width="102" height="190" rx="21" fill={color} /><rect x="3" y="3" width="102" height="190" rx="21" fill={fill('b')} />
        <circle cx="54" cy="78" r="34" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="6" /><circle cx="54" cy="78" r="34" fill="none" stroke="#000" strokeOpacity=".14" strokeWidth="1" />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={36 + i * 12} cy="172" r="3" fill={i < 3 ? '#e9ffb0' : '#000'} fillOpacity={i < 3 ? 1 : 0.25} />)}
      </g>)
    case 'buds':
      return f(<g>
        <g transform="translate(60 14)"><path d="M10 40a26 26 0 1 1 40 20v44a9 9 0 0 1-18 0V66A28 28 0 0 1 10 40Z" fill="#fbfcfc" /><path d="M10 40a26 26 0 1 1 40 20v44a9 9 0 0 1-18 0V66A28 28 0 0 1 10 40Z" fill={fill('b')} /><ellipse cx="12" cy="40" rx="8" ry="13" fill="#d8dcdd" /><rect x="39" y="22" width="8" height="15" rx="4" fill="#1b1d1c" /></g>
        <g transform="translate(180 14) scale(-1 1)"><path d="M10 40a26 26 0 1 1 40 20v44a9 9 0 0 1-18 0V66A28 28 0 0 1 10 40Z" fill="#fbfcfc" /><path d="M10 40a26 26 0 1 1 40 20v44a9 9 0 0 1-18 0V66A28 28 0 0 1 10 40Z" fill={fill('b')} /><ellipse cx="12" cy="40" rx="8" ry="13" fill="#d8dcdd" /><rect x="39" y="22" width="8" height="15" rx="4" fill="#1b1d1c" /></g>
        <rect x="58" y="122" width="124" height="96" rx="38" fill="#fdfdfd" /><rect x="58" y="122" width="124" height="96" rx="38" fill={fill('b')} opacity=".85" /><path d="M58 154h124" stroke="#000" strokeOpacity=".16" strokeWidth="1.500" /><rect x="106" y="151" width="28" height="7" rx="3.500" fill="#d8dcdd" /><circle cx="120" cy="176" r="3" fill="#b5d33d" />
      </g>, 72)
    case 'headphones':
      return f(<g>
        <path d="M52 130C44 20 196 20 188 130" fill="none" stroke={color} strokeWidth="19" strokeLinecap="round" /><path d="M52 130C44 20 196 20 188 130" fill="none" stroke="#000" strokeOpacity=".14" strokeWidth="19" strokeLinecap="round" /><path d="M56 122C52 28 188 28 184 122" fill="none" stroke={color} strokeWidth="12" /><path d="M58 96C66 40 130 34 150 46" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
        {[30, 156].map((x, i) => <g key={x}><rect x={i ? x - 6 : x + 34} y="122" width="18" height="86" rx="9" fill="#24272a" /><rect x={x} y="112" width="54" height="104" rx="26" fill={color} /><rect x={x} y="112" width="54" height="104" rx="26" fill={fill('b')} /></g>)}
      </g>, 92)
    case 'speaker':
      return f(<g>
        <path d="M152 50C190 26 206 66 172 74" fill="none" stroke="#24272a" strokeWidth="6" strokeLinecap="round" /><rect x="50" y="50" width="140" height="168" rx="40" fill={color} /><rect x="50" y="50" width="140" height="168" rx="40" fill={fill('b')} /><circle cx="120" cy="140" r="52" fill="#17191a" /><circle cx="120" cy="140" r="52" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="2" />
        {[42, 33, 24, 15].map((r) => <circle key={r} cx="120" cy="140" r={r} fill="none" stroke="#5e6467" strokeWidth="3" strokeDasharray=".1 7" strokeLinecap="round" />)}<circle cx="120" cy="140" r="5" fill="#b5d33d" />
      </g>, 78)
    case 'watch':
      return f(<g>
        <path d="M84 10h72l8 56H76ZM76 172h88l-8 50H84Z" fill="#363a3c" /><path d="M84 10h72l8 56H76ZM76 172h88l-8 50H84Z" fill={fill('b')} opacity=".8" />
        <rect x="62" y="54" width="116" height="132" rx="35" fill={color} /><rect x="62" y="54" width="116" height="132" rx="35" fill={fill('h')} /><rect x="178" y="92" width="7" height="25" rx="3" fill={color} stroke="#000" strokeOpacity=".3" /><rect x="67" y="59" width="106" height="122" rx="30" fill="#060707" />
        <circle cx="120" cy="120" r="38" fill="none" stroke="#2e3330" strokeWidth="9" /><circle cx="120" cy="120" r="38" fill="none" stroke="#b5d33d" strokeWidth="9" strokeLinecap="round" strokeDasharray="176 240" transform="rotate(-90 120 120)" /><circle cx="120" cy="120" r="25" fill="none" stroke="#2e3330" strokeWidth="8" /><circle cx="120" cy="120" r="25" fill="none" stroke="#f7f9ec" strokeWidth="8" strokeLinecap="round" strokeDasharray="100 160" transform="rotate(-90 120 120)" />
      </g>)
    case 'car':
      return f(<g transform="translate(76 26)">
        <path d="M14 78h60l-9 104a10 10 0 0 1-10 9H33a10 10 0 0 1-10-9Z" fill="#a9aeb0" /><path d="M14 78h60l-9 104a10 10 0 0 1-10 9H33a10 10 0 0 1-10-9Z" fill={fill('h')} /><rect x="6" y="112" width="14" height="26" rx="5" fill="#d9dcdd" /><rect x="68" y="112" width="14" height="26" rx="5" fill="#d9dcdd" />
        <rect x="0" y="0" width="88" height="84" rx="20" fill={color} /><rect x="0" y="0" width="88" height="84" rx="20" fill={fill('b')} /><rect x="16" y="18" width="56" height="16" rx="3" fill="#0a0b0b" /><rect x="20" y="22" width="48" height="5" fill="#e8eaea" /><rect x="26" y="50" width="36" height="12" rx="6" fill="#0a0b0b" stroke="#b5d33d" strokeWidth="1.500" />
      </g>, 40)
    default: // mount
      return f(<g>
        <path d="M110 128h20v64h-20Z" fill="#24272a" /><rect x="92" y="184" width="56" height="34" rx="9" fill={color} /><path d="M100 200h40" stroke="#fff" strokeOpacity=".3" strokeWidth="3" /><circle cx="124" cy="92" r="68" fill="#0c0d0d" opacity=".5" /><circle cx="120" cy="88" r="68" fill={color} /><circle cx="120" cy="88" r="68" fill={fill('b')} /><circle cx="120" cy="88" r="46" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="9" /><circle cx="120" cy="88" r="68" fill="none" stroke="#b5d33d" strokeWidth="2.500" />
      </g>)
  }
}

export const ART_KINDS = ['phone-pro', 'phone-dual', 'phone-air', 'phone-trio', 'phone-duo', 'case', 'case-clear', 'glass', 'glass-dark', 'lens', 'brick', 'puck', 'stand', 'cable', 'bank', 'car', 'buds', 'headphones', 'speaker', 'watch', 'mount']
