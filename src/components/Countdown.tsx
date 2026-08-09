import { useEffect, useState } from 'react'

function remaining(target: Date): string {
  const diff = Math.max(0, target.getTime() - Date.now())
  const days = Math.floor(diff / 86_400_000)
  const hours = Math.floor((diff / 3_600_000) % 24)
  const minutes = Math.floor((diff / 60_000) % 60)
  const seconds = Math.floor((diff / 1000) % 60)
  if (days > 0) return `${days}d ${hours}h ${minutes}m`
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  return `${minutes}m ${seconds}s`
}

/** Subtle one-line countdown — "Season 3 Release — 23h 41m 12s". */
export function LaunchLine({ target, label }: { target: Date; label: string }) {
  const [left, setLeft] = useState(() => remaining(target))

  useEffect(() => {
    const id = window.setInterval(() => setLeft(remaining(target)), 1000)
    return () => window.clearInterval(id)
  }, [target])

  return (
    <div className="launch-line" role="timer" aria-label={`Countdown to ${label}`}>
      <span className="dot" aria-hidden="true" />
      {label} — <strong>{left}</strong>
    </div>
  )
}
