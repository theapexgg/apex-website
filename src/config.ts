/**
 * Central site configuration. Everything external or seasonal lives here so
 * launch-day edits are a single file.
 */

export const SERVER_IP = 'play.theapex.gg'

export const DISCORD_URL = 'https://discord.gg/theapex'

export const STORE_URL = 'https://store.theapex.gg/'

/**
 * Leave empty to use bundled mock data ("Preview" badges shown).
 * Set to e.g. 'https://api.theapex.gg' once apex-api is deployed — boards and
 * profiles switch to live data automatically.
 */
const runtimeEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env

export const API_BASE = (runtimeEnv?.VITE_API_BASE ?? '').trim().replace(/\/$/, '')

export const IS_LIVE_DATA = API_BASE.length > 0

export const SEASON = {
  number: 3,
  numeral: 'III',
  label: 'Season Three',
  prizePool: 1200,
  mapWeeks: 4,
  teamSize: 8,
  region: 'Europe',
  sotw: new Date('2026-08-07T18:00:00Z'), // Fri Aug 7 2026, 20:00 CEST
  sotwLabel: 'Fri Aug 7, 2026 · 20:00 CEST',
}

export interface VoteSite {
  name: string
  /** TODO(launch): fill in the real vote URLs. Empty string renders a "soon" state. */
  url: string
}

export const VOTE_SITES: VoteSite[] = [
  { name: 'NameMC', url: '' },
  { name: 'Minecraft-MP', url: '' },
  { name: 'MinecraftServers.org', url: '' },
  { name: 'Planet Minecraft', url: '' },
  { name: 'TopG', url: '' },
]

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
  perWeek: { first: 100, second: 50 },
}

export interface Realm {
  name: string
  tagline: string
  description: string
  facts: string[]
}

/** TODO(launch): tune realm copy/facts to match the real Pantheon & Colosseum rulesets. */
export const REALMS: Realm[] = [
  {
    name: 'PANTHEON',
    tagline: 'Competitive KitPvP',
    description:
      'The main 4-week map. 8-man Teams fight for points through kills, KoTHs, and outposts — Team Top standings decide the $1,200 prize pool.',
    facts: ['4 Week Map', '8 Man Teams', 'KoTH & Outposts', 'Prize Payouts'],
  },
  {
    name: 'COLOSSEUM',
    tagline: 'Arena Combat',
    description:
      'Pure fighting, zero grind. Jump into arena battles and duels to sharpen your PvP between map fights — stats stay separate from the competitive realm.',
    facts: ['Instant Action', 'Duels & FFA', 'No Point Risk', 'Practice Kits'],
  },
]

/** True once SOTW has passed — flips the hero and status pill to the live state. */
export function isSeasonLive(): boolean {
  return Date.now() >= SEASON.sotw.getTime()
}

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
