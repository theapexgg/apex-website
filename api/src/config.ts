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
  networkcoreDatabase: process.env.NETWORKCORE_DATABASE?.trim() || 'networkcore',
  /** LuckPerms Mongo database (same cluster as ApexCore / NetworkCore). */
  luckpermsDatabase: process.env.LUCKPERMS_DATABASE?.trim() || 'minecraft',
  /** Collection name prefix from LuckPerms config (`data.table_prefix`). */
  luckpermsCollectionPrefix: process.env.LUCKPERMS_COLLECTION_PREFIX?.trim() || '',
  luckpermsGroupCacheMs: intEnv('LUCKPERMS_GROUP_CACHE_MS', 60_000, 5_000, 600_000),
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
  authRateLimit: intEnv('AUTH_RATE_LIMIT_PER_MINUTE', 20, 3, 120),
  registerRateLimit: intEnv('REGISTER_RATE_LIMIT_PER_MINUTE', 5, 1, 30),
  cacheMaxEntries: intEnv('CACHE_MAX_ENTRIES', 2500, 100, 20000),
  playerCacheMs: intEnv('PLAYER_CACHE_MS', 10000, 1000, 120000),
  searchCacheMs: intEnv('SEARCH_CACHE_MS', 15000, 1000, 120000),
  leaderboardCacheMs: intEnv('LEADERBOARD_CACHE_MS', 15000, 1000, 120000),
  /** Vote party meter — short so /vote stays close to in-game. */
  votePartyCacheMs: intEnv('VOTE_PARTY_CACHE_MS', 5000, 1000, 30000),
  votePartyGoal: intEnv('VOTE_PARTY_GOAL', 50, 1, 1000),
  teamCacheMs: intEnv('TEAM_CACHE_MS', 15000, 1000, 120000),
  /** How long Team Top up/down arrows compare against a frozen rank snapshot. */
  trendWindowMs: intEnv('TREND_WINDOW_MS', 600_000, 60_000, 3_600_000),
  /** Shared secret for ApexCore + Discord bot internal calls. */
  internalApiSecret: process.env.INTERNAL_API_SECRET?.trim() || '',
  /** Auto-grant accolades from live/archive stats. 0 disables the interval. */
  awardsSyncIntervalMs: intEnv('AWARDS_SYNC_INTERVAL_MS', 20 * 60_000, 0, 24 * 60 * 60_000),
  discordClientId: process.env.DISCORD_CLIENT_ID?.trim() || '',
  discordClientSecret: process.env.DISCORD_CLIENT_SECRET?.trim() || '',
  discordRedirectUri: process.env.DISCORD_REDIRECT_URI?.trim() || '',
  turnstileSecret: process.env.TURNSTILE_SECRET?.trim() || '',
  sessionTtlSeconds: intEnv('SESSION_TTL_SECONDS', 60 * 60 * 24 * 30, 3600, 60 * 60 * 24 * 90),
  verifyCodeTtlSeconds: intEnv('VERIFY_CODE_TTL_SECONDS', 600, 60, 3600),
  cookieSecure: boolEnv('COOKIE_SECURE', true),
  cookieDomain: process.env.COOKIE_DOMAIN?.trim() || '',
  siteUrl: process.env.SITE_URL?.trim() || 'https://www.theapex.gg',
  backgroundUrlAllowlist: (process.env.BACKGROUND_URL_ALLOWLIST || 'https://cdn.theapex.gg/,https://i.imgur.com/,https://imgur.com/,https://cdn.discordapp.com/')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
}
