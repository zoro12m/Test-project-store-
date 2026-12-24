'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="empty page"><h1>This page did not load</h1><p>Your cart is safe. Check your connection, then try again.</p><button className="btn" onClick={reset}>Try again</button></div>
}
