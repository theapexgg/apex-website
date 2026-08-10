/**
 * Central site configuration. Everything external or seasonal lives here so
 * launch-day edits are a single file.
 */

/** Public website origin — used for canonical / OG URLs. */
export const SITE_URL = 'https://www.theapex.gg'

/** Minecraft join address (also used in titles & social cards). */
export const SERVER_IP = 'play.theapex.gg'

export const DISCORD_URL = 'https://discord.gg/theapex'

/** Discord guild id — used for live presence count in the header widget. */
export const DISCORD_GUILD_ID = '1448021667967271077'

export const STORE_URL = 'https://store.theapex.gg/'

/**
 * Leave empty to use bundled mock data ("Preview" badges shown).
 * Set to e.g. 'https://api.theapex.gg' once apex-api is deployed — boards and
 * profiles switch to live data automatically.
 */
const runtimeEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env

export const API_BASE = (runtimeEnv?.VITE_API_BASE ?? '').trim().replace(/\/$/, '')

export const IS_LIVE_DATA = API_BASE.length > 0

/** Cloudflare Turnstile site key (public). Empty skips the widget in local/preview. */
export const TURNSTILE_SITE_KEY = (runtimeEnv?.VITE_TURNSTILE_SITE_KEY ?? '').trim()

/** Discord OAuth callback path on the SPA (must match Discord app redirect). */
export const DISCORD_CALLBACK_PATH = '/auth/discord/callback'

/** How often the leaderboards page re-fetches and shows “Updating in …”. */
export const LEADERBOARD_REFRESH_MS = 5 * 60 * 1000

/**
 * Live competitive season (current map data).
 * Season 3 countdown / marketing lives in NEXT_SEASON until reset.
 */
export const SEASON = {
  number: 2,
  numeral: 'II',
  label: 'Season Two',
  prizePool: 1200,
  mapWeeks: 4,
  teamSize: 8,
  region: 'Europe',
}

/** Next map — homepage countdown target until SOTW. */
export const NEXT_SEASON = {
  number: 3,
  numeral: 'III',
  label: 'Season Three',
  /** Friday 21 Aug 2026, 20:00 CEST (= 18:00 UTC). */
  sotw: new Date('2026-08-21T18:00:00Z'),
  /** Full label for countdown / news. */
  sotwLabel: 'Friday, August 21 — 20:00 CEST',
  /** Compact label for the top announcement bar. */
  sotwShort: 'Aug 21',
  /**
   * End of map — last sprint Monday + Team Top cashout.
   * 4 weeks from SOTW (Fri Aug 21) lands on Mon Sep 21.
   */
  eotw: new Date('2026-09-21T00:00:00+02:00'),
  eotwLabel: 'Monday, September 21',
  eotwShort: 'Sep 21',
}

/** True once Season 3 SOTW has passed. */
export function isSeasonLive(): boolean {
  return Date.now() >= NEXT_SEASON.sotw.getTime()
}

/** Season number to show in UI chrome (2 now, 3 after SOTW). */
export function displaySeasonNumber(): number {
  return isSeasonLive() ? NEXT_SEASON.number : SEASON.number
}

export interface VoteSite {
  name: string
  /** Empty string renders a "soon" state. */
  url: string
}

export const VOTE_SITES: VoteSite[] = [
  { name: 'Minecraft-MP', url: 'https://minecraft-mp.com/server/352777/vote/' },
  { name: 'MinecraftServers.org', url: 'https://minecraftservers.org/vote/682214' },
  { name: 'Minecraft Buzz', url: 'https://minecraft.buzz/vote/18480' },
  { name: 'Minelist', url: 'https://minelist.io/the-apex/vote' },
  { name: 'TopG', url: 'https://topg.org/minecraft-servers/server-678164' },
  { name: 'NameMC', url: 'https://namemc.com/server/play.theapex.gg' },
]

/**
 * Paste this into vote-list / server-list descriptions when you update listings.
 * Keep website field = https://www.theapex.gg
 */
export const LISTING_COPY = {
  title: 'THE APEX | Competitive KitPvP',
  motd: 'APEX ┃ Competitive KitPvP » Season 3 · $1,200 Prize Pool — Aug 21',
  website: SITE_URL,
  ip: SERVER_IP,
  discord: DISCORD_URL,
  tags: ['KitPvP', 'PvP', 'Competitive', 'Teams', 'Europe'],
  /** Full description — Season 3, Teams (not Clans). */
  description: [
    'THE APEX — Competitive KitPvP.',
    '',
    'Season 3 opens Friday, August 21 at 20:00 CEST.',
    '',
    'MAP',
    '• Duration: 4 weeks',
    '• Region: Europe',
    '• Teams: 8-man',
    '• Bow boosting enabled',
    '• Combat tag: 15 seconds',
    '• 4 outposts · 4 daily KoTHs',
    '',
    'PRIZE POOL — $1,200',
    'Team Top 1 — $200 + $150 store credit',
    'Team Top 2 — $75 + $100 store credit',
    'Team Top 3 — $25 + $50 store credit',
    'Weekly sprints — $110 / $40 to top two teams each week (4 weeks)',
    '',
    'IP: play.theapex.gg',
    'Website: https://www.theapex.gg',
    'Discord: https://discord.gg/theapex',
  ].join('\n'),
  /** Shorter blurb for sites with tight character limits. */
  shortDescription:
    'THE APEX — Competitive KitPvP. Season 3 — Aug 21. 8-man Teams, $1,200 prize pool. play.theapex.gg',
}

/** Monthly voter rewards, rank 1 → 3. */
export const VOTE_REWARDS = [
  { rank: 1, credit: 50 },
  { rank: 2, credit: 30 },
  { rank: 3, credit: 20 },
]

/** End-of-map Team Top payouts. Cash + store credit per placement. */
export const PRIZES = [
  { place: 'Team Top 1', cash: 200, credit: 150 },
  { place: 'Team Top 2', cash: 75, credit: 100 },
  { place: 'Team Top 3', cash: 25, credit: 50 },
]

/** Weekly sprint payouts — the rest of the $1,200 pool beyond end-of-map. */
export const WEEKLY_PRIZES = {
  weeks: 4,
  perWeek: { first: 110, second: 40 },
}

/**
 * Season 3 sprint windows. Points reset Monday 00:00 CEST.
 * Soft-start from SOTW Friday — first crown is the following Monday after a full race week.
 * Each row’s `payout` is when that week’s $110 / $40 is paid.
 */
export const SPRINT_SCHEDULE = [
  {
    week: 1,
    weekday: 'Monday',
    date: 'Aug 31',
    range: 'Aug 21 – Aug 30',
    payoutIso: '2026-08-31',
    final: false,
  },
  {
    week: 2,
    weekday: 'Monday',
    date: 'Sep 7',
    range: 'Aug 31 – Sep 6',
    payoutIso: '2026-09-07',
    final: false,
  },
  {
    week: 3,
    weekday: 'Monday',
    date: 'Sep 14',
    range: 'Sep 7 – Sep 13',
    payoutIso: '2026-09-14',
    final: false,
  },
  {
    week: 4,
    weekday: 'Monday',
    date: 'Sep 21',
    range: 'Sep 14 – Sep 20',
    payoutIso: '2026-09-21',
    final: true,
  },
] as const

export interface Realm {
  name: string
  tagline: string
  description: string
  facts: string[]
}

/** TODO(launch): tune realm copy/facts to match live Campaign & Gauntlet rulesets. */
export const REALMS: Realm[] = [
  {
    name: 'CAMPAIGN',
    tagline: 'Competitive KitPvP',
    description:
      'The main 4-week map. 8-man Teams fight for points through kills, KoTHs, and outposts — Team Top standings decide the $1,200 prize pool.',
    facts: ['4 Week Map', '8 Man Teams', 'KoTH & Outposts', 'Prize Payouts'],
  },
  {
    name: 'GAUNTLET',
    tagline: 'Arena Combat',
    description:
      'Pure fighting, zero grind. Jump into arena battles and duels to sharpen your PvP between map fights — stats stay separate from the Campaign realm.',
    facts: ['Instant Action', 'Duels & FFA', 'No Point Risk', 'Practice Kits'],
  },
]

export const MAP_FACTS = [
  { label: 'Duration', value: '4 Weeks' },
  { label: 'Region', value: 'Europe' },
  { label: 'Team Size', value: '8 Man' },
  { label: 'Points / Kill', value: '4 Points' },
  { label: 'Combat Tag', value: '15 Seconds' },
  { label: 'Bow Boosting', value: 'Enabled' },
  { label: 'Outposts', value: '4 Total' },
  { label: 'KoTH', value: '4 Daily' },
]
