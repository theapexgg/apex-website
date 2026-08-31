/**
 * Central site configuration. Everything external or seasonal lives here so
 * launch-day edits are a single file.
 */

/** Public website origin — used for canonical / OG URLs. */
export const SITE_URL = 'https://www.theapex.gg'

/** Minecraft join address (also used in titles & social cards). */
export const SERVER_IP = 'play.theapex.gg'

/** Java client version the network is built for. */
export const MC_VERSION = '1.8.9'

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
export const LEADERBOARD_REFRESH_MS = 60 * 60 * 1000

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
   * Last weekly payout (Mon Sep 21). Prize map stays up briefly after this;
   * OP realm stays online between seasons. Prize map resets for the next season.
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
  title: 'THE APEX | Competitive Teams & KitPvP',
  motd: 'APEX ┃ Competitive KitPvP » Season 3 · $150 / week + $600 credit — Aug 21',
  website: SITE_URL,
  ip: SERVER_IP,
  discord: DISCORD_URL,
  tags: ['KitPvP', 'PvP', 'Competitive', 'Teams', 'Europe'],
  /** Full description — Season 3, Teams (not Clans). */
  description: [
    'THE APEX is a competitive Teams and KitPvP network. Prize seasons, hosted in Europe. 1.8.9 — play.theapex.gg',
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
    'WEEKLY SPRINTS — paid every Monday (4 weeks)',
    '  #1 — $150 USD',
    '  #2 — $100 store credit',
    '  #3 — $50 store credit',
    'Store credit totals $600 across the season.',
    'After the last weekly payout (Sep 21) the prize map resets for the next season. OP stays online between maps.',
    '',
    'OP REALM — always online',
    '• Fun OP KitPvP',
    '• Top Team pays store credit (no IRL cash)',
    '• Grind credit → store power → compete on Prize',
    '',
    'IP: play.theapex.gg',
    'Website: https://www.theapex.gg',
    'Discord: https://discord.gg/theapex',
  ].join('\n'),
  /** Shorter blurb for sites with tight character limits. */
  shortDescription:
    'THE APEX is a competitive Teams and KitPvP network. Prize seasons, hosted in Europe. 1.8.9 — play.theapex.gg. Season 3 — Aug 21.',
}

/** Monthly voter rewards, rank 1 → 3. */
export const VOTE_REWARDS = [
  { rank: 1, credit: 50 },
  { rank: 2, credit: 30 },
  { rank: 3, credit: 20 },
]

/** Network-wide vote party goal — matches ApexCore `vote.party-goal`. */
export const VOTE_PARTY_GOAL = 50

/**
 * Weekly sprint podium, paid every Monday.
 * #1 is cash (USD); #2 and #3 are store credit.
 */
export const WEEKLY_PRIZES = {
  weeks: 4,
  podium: [
    { place: 1, amount: 150, kind: 'cash' },
    { place: 2, amount: 100, kind: 'credit' },
    { place: 3, amount: 50, kind: 'credit' },
  ],
} as const

/** Cash to #1 each Monday. */
export const WEEKLY_CASH = WEEKLY_PRIZES.podium[0].amount

/** Store credit per week across #2 and #3 — $600 over the season. */
export const WEEKLY_CREDIT = WEEKLY_PRIZES.podium
  .filter((p) => p.kind === 'credit')
  .reduce((sum, p) => sum + p.amount, 0)

/** Store credit paid throughout the season — not an end-of-map cashout. */
export const SEASON_CREDIT = WEEKLY_CREDIT * WEEKLY_PRIZES.weeks

/**
 * Season 3 sprint windows. Points reset Monday 00:00 CEST.
 * Soft-start from SOTW Friday — first crown is the following Monday after a full race week.
 * Each row’s `payoutIso` is when that week’s podium is paid.
 */
export const SPRINT_SCHEDULE = [
  {
    week: 1,
    weekday: 'Monday',
    date: 'Aug 31',
    range: 'Aug 21 – Aug 30',
    payoutIso: '2026-08-31',
  },
  {
    week: 2,
    weekday: 'Monday',
    date: 'Sep 7',
    range: 'Aug 31 – Sep 6',
    payoutIso: '2026-09-07',
  },
  {
    week: 3,
    weekday: 'Monday',
    date: 'Sep 14',
    range: 'Sep 7 – Sep 13',
    payoutIso: '2026-09-14',
  },
  {
    week: 4,
    weekday: 'Monday',
    date: 'Sep 21',
    range: 'Sep 14 – Sep 20',
    payoutIso: '2026-09-21',
  },
] as const

export interface Realm {
  name: string
  tagline: string
  description: string
  facts: string[]
}

/**
 * Network realms. Prize map cycles every ~4 weeks; OP stays online between seasons
 * so there is always somewhere to fight — and a store-credit path onto Prize.
 */
export const REALMS: Realm[] = [
  {
    name: 'TEAMS',
    tagline: 'Prize map',
    description:
      'Competitive Teams — the IRL payout map. 8-man rosters, kills and objectives, top three paid every Monday for four weeks.',
    facts: ['4 Week Sprints', '8 Man Teams', '$150 cash weekly', 'Real stakes'],
  },
  {
    name: 'OP',
    tagline: 'Always online',
    description:
      'Fun OP KitPvP that never goes down when the prize map resets. Top Team pays store credit — grind your way to ranks and keys, then show up on Prize.',
    facts: ['Always online', 'OP loadouts', 'Top Team credit', 'No IRL cash'],
  },
]

/**
 * OP realm Top Team — store credit only (no IRL cash).
 * Amounts stay generous; tune when the realm goes live.
 */
export const OP_TOP_TEAM = {
  payout: 'Store credit',
  cadence: 'Weekly Top Team',
  blurb:
    'Finish high on OP Team Top and earn store credit. Use it for ranks, keys, and gear so your clan can compete on the Prize map — even if you never open your wallet.',
} as const