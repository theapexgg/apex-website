import { useRef, useState } from 'react'
import { SERVER_IP } from '../config'

function copy(): void {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(SERVER_IP).catch(() => {})
  }
}

/** Large hero IP box with online dot + "Copied" flash. */
export function IpBox() {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number>(0)

  const onClick = () => {
    copy()
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <button type="button" className="ip-box" onClick={onClick} aria-label={`Copy server IP ${SERVER_IP}`}>
      <span className="dot" aria-hidden="true" />
      <span className="ip-text">{SERVER_IP}</span>
      <span className={`copied${copied ? ' show' : ''}`} aria-hidden="true">
        Copied
      </span>
    </button>
  )
}

/** Compact topbar copy button. */
export function CopyIpButton() {
  const [label, setLabel] = useState(SERVER_IP)
  const timer = useRef<number>(0)

  const onClick = () => {
    copy()
    setLabel('Copied!')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setLabel(SERVER_IP), 1200)
  }

  return (
    <button type="button" className="btn-copy" onClick={onClick} aria-label={`Copy server IP ${SERVER_IP}`}>
      {label}
    </button>
  )
}
