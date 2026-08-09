function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]
  if (!raw) return fallback
  const value = Number.parseInt(raw, 10)
  if (!Number.isFinite(value)) return fallback
  return Math.max(min, Math.min(max, value))
}

function boolEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name]
  if (!raw) return fallback
  return raw === '1' || raw.toLowerCase() === 'true'
}

const uri = process.env.MONGODB_URI?.trim()
if (!uri) throw new Error('MONGODB_URI is required')

export const config = {
  mongoUri: uri,
  database: process.env.MONGODB_DATABASE?.trim() || 'apexcore',
  host: process.env.API_HOST?.trim() || '0.0.0.0',
  port: intEnv('API_PORT', 3001, 1, 65535),
  corsOrigins: new Set(
    (process.env.CORS_ORIGINS || 'http://localhost:5173')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  ),
  trustProxy: boolEnv('TRUST_PROXY', false),
  requestTimeoutMs: intEnv('REQUEST_TIMEOUT_MS', 7000, 1000, 30000),
  rateLimit: intEnv('RATE_LIMIT_PER_MINUTE', 180, 10, 5000),
  cacheMaxEntries: intEnv('CACHE_MAX_ENTRIES', 2500, 100, 20000),
  playerCacheMs: intEnv('PLAYER_CACHE_MS', 10000, 1000, 120000),
  searchCacheMs: intEnv('SEARCH_CACHE_MS', 15000, 1000, 120000),
  leaderboardCacheMs: intEnv('LEADERBOARD_CACHE_MS', 15000, 1000, 120000),
  teamCacheMs: intEnv('TEAM_CACHE_MS', 15000, 1000, 120000),
  /** How long Team Top up/down arrows compare against a frozen rank snapshot. */
  trendWindowMs: intEnv('TREND_WINDOW_MS', 600_000, 60_000, 3_600_000),
}
