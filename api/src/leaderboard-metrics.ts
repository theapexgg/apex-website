import type { PublicPlayerDocument } from './types.js'

/** KDR board ignores low-sample records so 4/0 does not outrank a real season. */
export const KDR_MIN_KILLS = 25

export const PLAYER_FIELD_METRICS = {
  kills: 'kills',
  killstreaks: 'bestStreak',
  assists: 'assists',
  targets: 'targetKills',
  duels: 'duelWins',
  bounties: 'totalBountyEarned',
  claims: 'bountiesClaimedCount',
  wanted: 'bounty',
} as const satisfies Record<string, keyof PublicPlayerDocument>

export const PLAYER_STAT_METRICS = [
  'ffa_kills',
  'ffa_wins',
  'tdm_kills',
  'tdm_wins',
  'oitc_kills',
  'oitc_wins',
  'sumo_wins',
  'spleef_wins',
  'lms_wins',
  'blockparty_wins',
  'parkour_wins',
] as const

export type PlayerFieldMetric = keyof typeof PLAYER_FIELD_METRICS
export type PlayerStatMetric = (typeof PLAYER_STAT_METRICS)[number]
export type PlayerBoardMetric = PlayerFieldMetric | PlayerStatMetric | 'kdr'

export const PLAYER_BOARD_METRICS: PlayerBoardMetric[] = [
  ...(Object.keys(PLAYER_FIELD_METRICS) as PlayerFieldMetric[]),
  'kdr',
  ...PLAYER_STAT_METRICS,
]

export function isPlayerFieldMetric(metric: string): metric is PlayerFieldMetric {
  return Object.prototype.hasOwnProperty.call(PLAYER_FIELD_METRICS, metric)
}

export function isPlayerStatMetric(metric: string): metric is PlayerStatMetric {
  return (PLAYER_STAT_METRICS as readonly string[]).includes(metric)
}

export function emptyPlayerBoards<T>(): Record<PlayerBoardMetric, T[]> {
  const boards = {} as Record<PlayerBoardMetric, T[]>
  for (const key of PLAYER_BOARD_METRICS) boards[key] = []
  return boards
}

export function statValue(doc: PublicPlayerDocument, key: string): number {
  const stats = doc.stats
  if (!stats || typeof stats !== 'object') return 0
  const value = stats[key]
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0
}

export function computeKdr(kills: number, deaths: number): number {
  if (!Number.isFinite(kills) || kills <= 0) return 0
  if (!Number.isFinite(deaths) || deaths <= 0) return kills
  return kills / deaths
}
