/** Curated arena / minigame keys — not the full Mongo stats dump. */

export type ModeBreakdown = {
  id: string
  label: string
  kills: number
  deaths: number
  wins: number
  /** Relative activity for the bar (not raw kill spam). */
  score: number
  detail: string
  /** Leaderboard metric for the mode's main brag stat. */
  board: string
}

type ModeDef = {
  id: string
  label: string
  kills?: string
  deaths?: string
  wins?: string
  board: string
}

/** Event / minigame modes. Excludes fish, tokens, generic counters. */
const MINIGAME_MODES: ModeDef[] = [
  { id: 'ffa', label: 'FFA', kills: 'ffa_kills', deaths: 'ffa_deaths', wins: 'ffa_wins', board: 'ffa_kills' },
  { id: 'tdm', label: 'TDM', kills: 'tdm_kills', deaths: 'tdm_deaths', wins: 'tdm_wins', board: 'tdm_kills' },
  { id: 'oitc', label: 'OITC', kills: 'oitc_kills', deaths: 'oitc_deaths', wins: 'oitc_wins', board: 'oitc_kills' },
  { id: 'sumo', label: 'Sumo', wins: 'sumo_wins', board: 'sumo_wins' },
  { id: 'spleef', label: 'Spleef', deaths: 'spleef_deaths', wins: 'spleef_wins', board: 'spleef_wins' },
  { id: 'lms', label: 'LMS', wins: 'lms_wins', board: 'lms_wins' },
  { id: 'blockparty', label: 'Block Party', wins: 'blockparty_wins', board: 'blockparty_wins' },
  { id: 'parkour', label: 'Parkour', wins: 'parkour_wins', board: 'parkour_wins' },
]

function n(stats: Record<string, number>, key?: string): number {
  if (!key) return 0
  const v = stats[key]
  return typeof v === 'number' && v > 0 ? v : 0
}

function formatDetail(kills: number, deaths: number, wins: number): string {
  const parts: string[] = []
  if (kills > 0) parts.push(`${kills.toLocaleString('en-US')} ${kills === 1 ? 'kill' : 'kills'}`)
  if (deaths > 0) parts.push(`${deaths.toLocaleString('en-US')} ${deaths === 1 ? 'death' : 'deaths'}`)
  if (wins > 0) parts.push(`${wins.toLocaleString('en-US')} ${wins === 1 ? 'win' : 'wins'}`)
  return parts.join(' · ')
}

/**
 * Build a clean events/minigames list from raw modeStats.
 * Score weights wins over raw kills so kill-spam modes don't dominate.
 */
export function buildModeBreakdown(modeStats: Record<string, number>): ModeBreakdown[] {
  const rows: ModeBreakdown[] = []

  for (const def of MINIGAME_MODES) {
    const kills = n(modeStats, def.kills)
    const deaths = n(modeStats, def.deaths)
    const wins = n(modeStats, def.wins)
    if (kills + deaths + wins <= 0) continue

    const score = wins * 8 + Math.min(kills, 250) + Math.min(deaths, 80)
    rows.push({
      id: def.id,
      label: def.label,
      kills,
      deaths,
      wins,
      score,
      detail: formatDetail(kills, deaths, wins),
      board: kills > 0 ? def.board : def.wins || def.board,
    })
  }

  return rows.sort((a, b) => b.score - a.score)
}

const labels: Record<string, string> = {
  wins: 'Wins',
  ffa_kills: 'FFA Kills',
  ffa_wins: 'FFA Wins',
  tdm_kills: 'TDM Kills',
  tdm_wins: 'TDM Wins',
  sumo_wins: 'Sumo Wins',
  parkour_wins: 'Parkour Wins',
  fish_caught: 'Fish Caught',
  oitc_wins: 'OITC Wins',
  lms_wins: 'LMS Wins',
  spleef_wins: 'Spleef Wins',
  blockparty_wins: 'Block Party Wins',
}

export function playerStatLabel(key: string): string {
  const known = labels[key]
  if (known) return known
  return key
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}
