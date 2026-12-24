/** Drawn in a 120 x 44 box, driving to the right. */
export function Truck({ className, label }: { className?: string; label?: string }) {
  return (
    <svg className={'truck ' + (className ?? '')} viewBox="0 0 120 44" aria-hidden="true">
      <rect x="2" y="3" width="80" height="29" rx="4" fill="var(--truck, #1b1d1c)" /><path d="M2 27C22 12 48 9 82 11" fill="none" stroke="#b5d33d" strokeWidth="2.200" />
      {label && <text x="40" y="26" fontSize="9" fontWeight="700" fill="#fff">{label}</text>}
      <path d="M84 11h13c3 0 5 1 7 4l6 8 5 2c1.500.6 2 1.500 2 3v4H84Z" fill="#f7f8f8" stroke="#1b1d1c" strokeWidth="1.200" /><path d="M89 14h7c2.500 0 3.500.7 5 2.700l4 6.300H89Z" fill="#2f3634" /><path d="M94 14h3l-4 9h-3Z" fill="#fff" opacity=".3" />
      <rect x="113" y="26" width="4" height="3.500" rx="1" fill="#b5d33d" /><rect x="2" y="31" width="115" height="3" rx="1.500" fill="#4b504e" />
      {[18, 30, 100].map((x) => <g key={x} className="wheel" style={{ transformOrigin: `${x}px 35px` }}><circle cx={x} cy="35" r="6.500" fill="#1b1d1c" /><circle cx={x} cy="35" r="3" fill="#d6dadb" /><path d={`M${x - 3} 35h6M${x} 32v6`} stroke="#1b1d1c" /></g>)}
    </svg>
  )
}
