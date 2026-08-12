import type { AwardDocument } from '../types-auth.js'

export type AwardTier = AwardDocument['tier']

export const KILLS_100_THRESHOLD = 100
export const KDR_50_THRESHOLD = 50

/** Placement ranks that grant season accolades (1=champion, 2=runner-up, 3=third). */
export const PLACEMENT_RANKS = [1, 2, 3] as const

export type PlacementRank = (typeof PLACEMENT_RANKS)[number]

export function kills100Id(season: number): string {
  return `s${season}-kills-100`
}

export function kdr50Id(season: number): string {
  return `s${season}-kdr-50`
}

export function championId(season: number): string {
  return `s${season}-champion`
}

export function runnerUpId(season: number): string {
  return `s${season}-runnerup`
}

export function thirdId(season: number): string {
  return `s${season}-third`
}

export function lmsWinnerId(season: number): string {
  return `s${season}-lms-winner`
}

/** All placement award ids for a season (used to replace standings each live sync). */
export function placementIds(season: number): string[] {
  return [championId(season), runnerUpId(season), thirdId(season)]
}

/** LMS id is recomputed each live sync (sole max winner may change). */
export function liveReplaceableIds(season: number): string[] {
  return [...placementIds(season), lmsWinnerId(season)]
}

export function computeKdr(kills: number, deaths: number): number {
  if (deaths === 0) return kills
  return kills / deaths
}

export function kills100Award(season: number, kills: number): AwardDocument {
  return {
    id: kills100Id(season),
    label: '100 Kills',
    detail: `${kills.toLocaleString('en-US')} kills in Season ${season}`,
    tier: 'bronze',
  }
}

export function kdr50Award(season: number, kdr: number): AwardDocument {
  const rounded = Number.isInteger(kdr) ? String(kdr) : kdr.toFixed(1)
  return {
    id: kdr50Id(season),
    label: '50 KDR',
    detail: `${rounded} KDR in Season ${season}`,
    tier: 'silver',
  }
}

export function placementAward(
  season: number,
  rank: PlacementRank,
  teamTag: string,
): AwardDocument {
  if (rank === 1) {
    return {
      id: championId(season),
      label: `Season ${season} Champion`,
      detail: `Team Top #1 with ${teamTag}`,
      tier: 'gold',
    }
  }
  if (rank === 2) {
    return {
      id: runnerUpId(season),
      label: `Season ${season} Runner-Up`,
      detail: `Team Top #2 with ${teamTag}`,
      tier: 'silver',
    }
  }
  return {
    id: thirdId(season),
    label: `Season ${season} Third Place`,
    detail: `Team Top #3 with ${teamTag}`,
    tier: 'bronze',
  }
}

export function lmsWinnerAward(season: number, wins: number): AwardDocument {
  return {
    id: lmsWinnerId(season),
    label: 'LMS Winner',
    detail: `${wins.toLocaleString('en-US')} LMS wins in Season ${season}`,
    tier: 'gold',
  }
}

/** Past-season specials that cannot be derived from live stats or archives. */
export const HISTORICAL_PLAYER_AWARDS: Array<{ ign: string; award: AwardDocument }> = [
  {
    ign: 'Valendria',
    award: {
      id: lmsWinnerId(1),
      label: 'LMS Winner',
      detail: 'Last Man Standing winner of Season 1',
      tier: 'gold',
    },
  },
]

export function intStat(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0
}

export function lmsWinsFromStats(stats: Record<string, unknown> | undefined): number {
  if (!stats) return 0
  return intStat(stats.lms_wins)
}
