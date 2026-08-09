import { useEffect, useState } from 'react'

interface Parts {
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

function partsUntil(target: Date): Parts {
  const diff = Math.max(0, target.getTime() - Date.now())
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    done: diff <= 0,
  }
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** Compact typographic countdown for the home hero. */
export function LaunchLine({ target, label }: { target: Date; label: string }) {
  const [parts, setParts] = useState(() => partsUntil(target))

  useEffect(() => {
    const id = window.setInterval(() => setParts(partsUntil(target)), 1000)
    return () => window.clearInterval(id)
  }, [target])

  const showDays = parts.days > 0

  return (
    <div className="launch-clock" role="timer" aria-label={`Countdown to ${label}`}>
      <p className="launch-kicker">{label}</p>
      <div className="launch-digits" aria-hidden="true">
        {showDays && (
          <>
            <span className="launch-unit">
              <strong>{parts.days}</strong>
              <small>Days</small>
            </span>
            <span className="launch-sep" />
          </>
        )}
        <span className="launch-unit">
          <strong>{pad(parts.hours)}</strong>
          <small>Hours</small>
        </span>
        <span className="launch-sep" />
        <span className="launch-unit">
          <strong>{pad(parts.minutes)}</strong>
          <small>Mins</small>
        </span>
        {!showDays && (
          <>
            <span className="launch-sep" />
            <span className="launch-unit">
              <strong>{pad(parts.seconds)}</strong>
              <small>Secs</small>
            </span>
          </>
        )}
      </div>
      <span className="visually-hidden">
        {showDays
          ? `${parts.days} days ${parts.hours} hours ${parts.minutes} minutes`
          : `${parts.hours} hours ${parts.minutes} minutes ${parts.seconds} seconds`}
      </span>
    </div>
  )
}
