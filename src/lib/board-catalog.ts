import type { Leaderboards, StatRow } from '../types'

export const KDR_MIN_KILLS = 25

export const TEAM_BOARDS = [
  { key: 'points', label: 'Points', unit: 'Points', champion: 'Most Points', title: 'Team Top' },
  { key: 'kills', label: 'Kills', unit: 'Kills', champion: 'Most Kills', title: 'Team Kills' },
  { key: 'koth', label: 'KoTH', unit: 'KoTH', champion: 'Most KoTH', title: 'KoTH Wins' },
] as const

export const PLAYER_GROUPS = [
  { key: 'combat', label: 'Combat' },
  { key: 'events', label: 'Events' },
  { key: 'bounties', label: 'Bounties' },
  { key: 'votes', label: 'Votes' },
] as const

export const PLAYER_BOARDS = [
  { key: 'kills', group: 'combat', label: 'Kills', unit: 'Kills', champion: 'Most Kills' },
  { key: 'kdr', group: 'combat', label: 'KDR', unit: 'KDR', champion: 'Highest KDR', format: 'kdr', note: `Min ${KDR_MIN_KILLS} kills` },
  { key: 'assists', group: 'combat', label: 'Assists', unit: 'Assists', champion: 'Most Assists' },
  { key: 'killstreaks', group: 'combat', label: 'Streaks', unit: 'Best Streak', champion: 'Best Streak' },
  { key: 'targets', group: 'combat', label: 'Targets', unit: 'Target Kills', champion: 'Most Targets' },
  { key: 'duels', group: 'combat', label: 'Duels', unit: 'Wins', champion: 'Most Duel Wins' },

  { key: 'ffa_kills', group: 'events', label: 'FFA', unit: 'Kills', champion: 'Most FFA Kills' },
  { key: 'ffa_wins', group: 'events', label: 'FFA Wins', unit: 'Wins', champion: 'Most FFA Wins' },
  { key: 'tdm_kills', group: 'events', label: 'TDM', unit: 'Kills', champion: 'Most TDM Kills' },
  { key: 'tdm_wins', group: 'events', label: 'TDM Wins', unit: 'Wins', champion: 'Most TDM Wins' },
  { key: 'oitc_kills', group: 'events', label: 'OITC', unit: 'Kills', champion: 'Most OITC Kills' },
  { key: 'oitc_wins', group: 'events', label: 'OITC Wins', unit: 'Wins', champion: 'Most OITC Wins' },
  { key: 'sumo_wins', group: 'events', label: 'Sumo', unit: 'Wins', champion: 'Most Sumo Wins' },
  { key: 'spleef_wins', group: 'events', label: 'Spleef', unit: 'Wins', champion: 'Most Spleef Wins' },
  { key: 'lms_wins', group: 'events', label: 'LMS', unit: 'Wins', champion: 'Most LMS Wins' },
  { key: 'blockparty_wins', group: 'events', label: 'Block Party', unit: 'Wins', champion: 'Most Block Party Wins' },
  { key: 'parkour_wins', group: 'events', label: 'Parkour', unit: 'Wins', champion: 'Most Parkour Wins' },

  { key: 'bounties', group: 'bounties', label: 'Earned', unit: 'Bounty', champion: 'Most Bounty' },
  { key: 'claims', group: 'bounties', label: 'Claims', unit: 'Claims', champion: 'Most Claims' },
  { key: 'wanted', group: 'bounties', label: 'Wanted', unit: 'Bounty', champion: 'Most Wanted' },

  { key: 'votes', group: 'votes', label: 'Votes', unit: 'Votes', champion: 'Most Votes' },
] as const

export type TeamBoardKey = (typeof TEAM_BOARDS)[number]['key']
export type PlayerGroupKey = (typeof PLAYER_GROUPS)[number]['key']
export type PlayerBoardKey = (typeof PLAYER_BOARDS)[number]['key']

const PLAYER_BOARD_KEYS = new Set<string>(PLAYER_BOARDS.map((board) => board.key))
const TEAM_BOARD_KEYS = new Set<string>(TEAM_BOARDS.map((board) => board.key))

export function isPlayerBoardKey(value: string): value is PlayerBoardKey {
  return PLAYER_BOARD_KEYS.has(value)
}

export function isTeamBoardKey(value: string): value is TeamBoardKey {
  return TEAM_BOARD_KEYS.has(value)
}

export function playerBoardsIn(group: PlayerGroupKey) {
  return PLAYER_BOARDS.filter((board) => board.group === group)
}

export function groupForBoard(key: PlayerBoardKey): PlayerGroupKey {
  return PLAYER_BOARDS.find((board) => board.key === key)?.group ?? 'combat'
}

export function playerRows(data: Leaderboards, key: PlayerBoardKey): StatRow[] {
  if (key === 'votes') return []
  const mapped = data.players?.[key]
  if (mapped) return mapped
  if (key === 'kills') return data.kills
  if (key === 'killstreaks') return data.killstreaks
  return []
}

export function boardFormat(board: (typeof PLAYER_BOARDS)[number]): 'number' | 'kdr' {
  return 'format' in board && board.format === 'kdr' ? 'kdr' : 'number'
}

export function teamRows(data: Leaderboards, key: TeamBoardKey) {
  if (key === 'kills') return data.teamKills ?? []
  if (key === 'koth') return data.teamKoth ?? []
  return data.teams
}
