export function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

/** Clan ranks from the game; recruits display as regular members. */
export function displayClanRole(role: string): string {
  return role === 'RECRUIT' ? 'MEMBER' : role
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

/** Compact relative time for presence badges: "5M", "2H", "3D". */
export function formatTimeAgo(iso: string, now = Date.now()): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return '0S'
  const seconds = Math.max(0, Math.floor((now - then) / 1000))
  if (seconds < 60) return `${seconds}S`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}M`
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return `${hours}H`
  const days = Math.floor(hours / 24)
  return `${days}D`
}

/** skins.mcstats.com — prefers Mojang UUID; also accepts shorthands like `steve`. */
const SKIN_BASE = 'https://skins.mcstats.com'

/** Face sizes allowed by MCStats (powers of two). */
const FACE_SIZES = [16, 32, 64, 128, 256] as const

function skinId(id: string): string {
  return encodeURIComponent(id.trim())
}

function snapFaceSize(size: number): number {
  return FACE_SIZES.reduce((best, n) => (Math.abs(n - size) < Math.abs(best - size) ? n : best))
}

/** 2D face — pass UUID when available. */
export function skinHeadUrl(id: string, size = 32): string {
  return `${SKIN_BASE}/face/${skinId(id)}?size=${snapFaceSize(size)}`
}

/** Full-body front render (MCStats). `width` kept for call-site compat; scale caps at 2. */
export function skinBodyUrl(id: string, _width = 160): string {
  return `${SKIN_BASE}/body/front/${skinId(id)}?scale=2`
}

/** Isometric 3D head (skull) render. */
export function skinHeadIsoUrl(id: string, _size = 84): string {
  return `${SKIN_BASE}/skull/${skinId(id)}`
}

/** Upper-body bust — same Full Body front crop language as champions/staff. */
export function skinBustUrl(id: string, _size = 120): string {
  return `${SKIN_BASE}/body/front/${skinId(id)}?scale=2`
}

/**
 * Full-body front render — used on staff cards, champions, and podiums.
 * Prefer UUID over username (MCStats rejects plain names).
 */
export function skinBust3dUrl(id: string, _size = 180): string {
  return `${SKIN_BASE}/body/front/${skinId(id)}?scale=2`
}

/** Full-body front (alias of skinBodyUrl). */
export function skinBodyIsoUrl(id: string, _size = 180): string {
  return `${SKIN_BASE}/body/front/${skinId(id)}?scale=2`
}
