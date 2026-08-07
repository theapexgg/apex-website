export function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

export function formatKdr(n: number): string {
  return n.toFixed(2)
}

export function formatPlaytime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  if (hours < 1) return `${Math.floor(seconds / 60)}m`
  if (hours < 100) {
    const mins = Math.floor((seconds % 3600) / 60)
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }
  return `${formatNumber(hours)}h`
}

export function formatDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** "2025-04-12" → "Apr 2025" — used for "Player since" / "Founded" tags. */
export function formatMonthYear(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

export function skinHeadUrl(name: string, size = 28): string {
  return `https://mc-heads.net/avatar/${encodeURIComponent(name)}/${size}`
}

export function skinBodyUrl(name: string, width = 160): string {
  return `https://mc-heads.net/body/${encodeURIComponent(name)}/${width}`
}

/** Isometric 3D head render. */
export function skinHeadIsoUrl(name: string, size = 84): string {
  return `https://mc-heads.net/head/${encodeURIComponent(name)}/${size}`
}

/** Flat bust render — head, torso, and arms (square image). */
export function skinBustUrl(name: string, size = 120): string {
  return `https://minotar.net/bust/${encodeURIComponent(name)}/${size}`
}

/**
 * 3D waist-up bust — same isometric language as skinHeadIsoUrl, but upper body.
 * Used on staff cards and player champions.
 */
export function skinBust3dUrl(name: string, size = 180): string {
  return `https://vzge.me/bust/${size}/${encodeURIComponent(name)}`
}

/** Isometric 3D full-body render (mc-heads, same family as /head). */
export function skinBodyIsoUrl(name: string, size = 180): string {
  return `https://mc-heads.net/body/${encodeURIComponent(name)}/${size}`
}
