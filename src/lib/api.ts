import { API_BASE, SEASON, VOTE_PARTY_GOAL } from '../config'
import type {
  Leaderboards,
  NewsPost,
  PlayerProfile,
  PlayerSummary,
  StatRow,
  TeamProfile,
  TeamRow,
  Trend,
  VoteParty,
  VoteRow,
} from '../types'
import { PLAYERS, PLAYER_AWARDS } from '../data/players'
import { TEAMS, TEAM_AWARDS } from '../data/teams'
import { NEWS } from '../data/news'
import { ApiError, apiClient } from './http'

export interface SeasonsInfo {
  current: number
  available: number[]
  archived: number[]
}

const MOCK_DELAY_MS = 250

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), MOCK_DELAY_MS))
}

function mockSeed(name: string, salt: number, max: number): number {
  let h = salt
  for (let i = 0; i < name.length; i++) h = (h * 33 + name.charCodeAt(i)) >>> 0
  return (h % max) + 1
}

function mockStat(name: string, salt: number, max: number): number {
  const value = mockSeed(name, salt, max)
  return value > Math.floor(max * 0.12) ? value : 0
}

function seasonQuery(season?: number): string {
  return season != null && season > 0 ? `?season=${season}` : ''
}

function mockLeaderboards(): Leaderboards {
  const teams: TeamRow[] = TEAMS.slice()
    .sort((a, b) => b.points - a.points)
    .map((t, i) => {
      const roster = PLAYERS.filter((p) => p.team === t.tag)
      const leader = roster.find((p) => p.role === 'LEADER')?.name
      const others = roster.filter((p) => p.role !== 'LEADER').map((p) => p.name)
      return {
        rank: i + 1,
        name: t.name,
        tag: t.tag,
        members: roster.length || 6,
        maxMembers: t.maxMembers,
        points: t.points,
        trend: t.trend,
        leader,
        membersPreview: [...(leader ? [leader] : []), ...others].slice(0, 4),
      }
    })

  const teamBoard = (pick: (t: (typeof TEAMS)[number]) => number): TeamRow[] =>
    TEAMS.slice()
      .sort((a, b) => pick(b) - pick(a) || a.name.localeCompare(b.name))
      .filter((t) => pick(t) > 0)
      .slice(0, 10)
      .map((t, i) => {
        const base = teams.find((row) => row.tag === t.tag)
        return {
          rank: i + 1,
          name: t.name,
          tag: t.tag,
          members: base?.members ?? 6,
          maxMembers: t.maxMembers,
          points: pick(t),
          trend: t.trend,
          leader: base?.leader,
          membersPreview: base?.membersPreview,
        }
      })

  const votes: VoteRow[] = PLAYERS.slice()
    .sort((a, b) => b.monthlyVotes - a.monthlyVotes)
    .slice(0, 10)
    .map((p, i) => ({ rank: i + 1, name: p.name, votes: p.monthlyVotes }))

  const sampleTrend = (i: number): Trend => (i % 3 === 1 ? 'up' : i % 3 === 2 ? 'down' : 'flat')

  const rankPlayers = (pick: (p: (typeof PLAYERS)[number]) => number): StatRow[] =>
    PLAYERS.slice()
      .map((p) => ({ p, value: pick(p) }))
      .filter((row) => row.value > 0)
      .sort((a, b) => b.value - a.value || a.p.name.localeCompare(b.p.name))
      .slice(0, 10)
      .map((row, i) => ({
        rank: i + 1,
        name: row.p.name,
        value: row.value,
        trend: sampleTrend(i),
      }))

  const kills = rankPlayers((p) => p.kills)
  const killstreaks = rankPlayers((p) => p.bestStreak)
  const players: Record<string, StatRow[]> = {
    kills,
    killstreaks,
    assists: rankPlayers((p) => Math.round(p.kills * 0.22)),
    kdr: rankPlayers((p) => (p.deaths === 0 ? p.kills : p.kills / p.deaths)),
    targets: rankPlayers((p) => p.targetKills),
    duels: rankPlayers((p) => Math.max(1, Math.round(p.kills * 0.08))),
    bounties: rankPlayers((p) => p.kills * 12),
    claims: rankPlayers((p) => p.targetKills),
    wanted: rankPlayers((p) => mockSeed(p.name, 9, 1800)),
    ffa_kills: rankPlayers((p) => mockSeed(p.name, 2, 220)),
    ffa_wins: rankPlayers((p) => mockSeed(p.name, 3, 40)),
    tdm_kills: rankPlayers((p) => mockSeed(p.name, 4, 160)),
    tdm_wins: rankPlayers((p) => mockSeed(p.name, 5, 28)),
    oitc_kills: rankPlayers((p) => mockSeed(p.name, 6, 90)),
    oitc_wins: rankPlayers((p) => mockSeed(p.name, 7, 18)),
    sumo_wins: rankPlayers((p) => mockSeed(p.name, 8, 24)),
    spleef_wins: rankPlayers((p) => mockSeed(p.name, 11, 16)),
    lms_wins: rankPlayers((p) => mockSeed(p.name, 13, 9)),
    blockparty_wins: rankPlayers((p) => mockSeed(p.name, 17, 14)),
    parkour_wins: rankPlayers((p) => mockSeed(p.name, 19, 11)),
  }

  return {
    updatedAt: Date.now(),
    teams,
    teamKills: teamBoard((t) => t.kills),
    teamKoth: teamBoard((t) => t.kothWins),
    votes,
    kills,
    killstreaks,
    players,
  }
}

function fallbackSeasons(): SeasonsInfo {
  return {
    current: SEASON.number,
    available: [SEASON.number],
    archived: [],
  }
}

export function getSeasons(): Promise<SeasonsInfo> {
  if (!API_BASE) return delay(fallbackSeasons())
  return apiClient.get<SeasonsInfo>('/api/seasons').catch(() => fallbackSeasons())
}

export function getLeaderboards(season?: number): Promise<Leaderboards> {
  if (API_BASE) return apiClient.get<Leaderboards>(`/api/leaderboards${seasonQuery(season)}`)
  return delay(mockLeaderboards())
}

function mockVoteParty(): VoteParty {
  const count = 23
  return {
    count,
    goal: VOTE_PARTY_GOAL,
    remaining: VOTE_PARTY_GOAL - count,
    progress: count / VOTE_PARTY_GOAL,
    updatedAt: Date.now(),
  }
}

export function getVoteParty(): Promise<VoteParty> {
  if (API_BASE) return apiClient.get<VoteParty>('/api/vote-party')
  return delay(mockVoteParty())
}

export function searchPlayers(query: string, limit = 8): Promise<PlayerSummary[]> {
  if (API_BASE) {
    return apiClient
      .get<{ results: PlayerSummary[] }>(`/api/players/search?q=${encodeURIComponent(query)}&limit=${limit}`)
      .then((result) => result.results)
  }
  const q = query.trim().toLowerCase()
  if (!q) return Promise.resolve([])
  return delay(
    PLAYERS.filter((player) => player.name.toLowerCase().includes(q))
      .slice(0, limit)
      .map((player) => ({ name: player.name })),
  )
}

export function getPlayer(name: string, season?: number): Promise<PlayerProfile | null> {
  if (API_BASE) {
    return apiClient
      .get<PlayerProfile>(`/api/players/${encodeURIComponent(name)}${seasonQuery(season)}`)
      .catch((error) => {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      })
  }
  const player = PLAYERS.find((entry) => entry.name.toLowerCase() === name.toLowerCase())
  if (!player) return delay(null)
  const rankIn = (sorted: typeof PLAYERS) => sorted.findIndex((entry) => entry.name === player.name) + 1 || undefined
  const team = player.team ? TEAMS.find((entry) => entry.tag === player.team) ?? null : null
  const assists = Math.round(player.kills * 0.22)
  const duelWins = Math.max(1, Math.round(player.kills * 0.08))
  const duelLosses = Math.max(1, Math.round(duelWins * (0.35 + mockSeed(player.name, 1, 55) / 100)))
  const duelTotal = duelWins + duelLosses
  const xp = 12000 + mockSeed(player.name, 21, 54000)
  const level = 14 + mockSeed(player.name, 27, 28)
  const xpForNextLevel = 2500
  const xpIntoLevel = mockSeed(player.name, 29, 2499)
  return delay({
    name: player.name,
    kills: player.kills,
    deaths: player.deaths,
    assists,
    kdr: player.deaths === 0 ? player.kills : player.kills / player.deaths,
    streak: player.streak,
    bestStreak: player.bestStreak,
    targetKills: player.targetKills,
    playtimeSeconds: player.playtimeSeconds,
    clan: team ? { name: team.name, tag: team.tag, role: player.role } : null,
    monthlyVotes: player.monthlyVotes,
    ranks: {
      kills: rankIn(PLAYERS.slice().sort((a, b) => b.kills - a.kills)),
      killstreaks: rankIn(PLAYERS.slice().sort((a, b) => b.bestStreak - a.bestStreak)),
      votes: rankIn(PLAYERS.slice().sort((a, b) => b.monthlyVotes - a.monthlyVotes)),
      assists: rankIn(PLAYERS.slice().sort((a, b) => Math.round(b.kills * 0.22) - Math.round(a.kills * 0.22))),
      duels: rankIn(PLAYERS.slice().sort((a, b) => Math.round(b.kills * 0.08) - Math.round(a.kills * 0.08))),
    },
    firstJoin: player.firstJoin,
    presence: {
      state: 'offline',
      server: 'hub',
      lastSeenAt: new Date(Date.now() - 1000 * 60 * 37).toISOString(),
    },
    networkRank: { id: 'apex', label: 'APEX', weight: 100 },
    profile: { xp, level, xpIntoLevel, xpForNextLevel },
    duels: { wins: duelWins, losses: duelLosses, winRate: (duelWins / duelTotal) * 100 },
    bounties: {
      current: mockSeed(player.name, 9, 1800),
      totalEarned: player.kills * 12,
      claimed: player.targetKills,
    },
    modeStats: {
      ffa_kills: mockStat(player.name, 2, 220),
      ffa_deaths: mockStat(player.name, 22, 90),
      ffa_wins: mockStat(player.name, 3, 40),
      tdm_kills: mockStat(player.name, 4, 160),
      tdm_deaths: mockStat(player.name, 23, 80),
      tdm_wins: mockStat(player.name, 5, 28),
      oitc_kills: mockStat(player.name, 6, 90),
      oitc_deaths: mockStat(player.name, 24, 55),
      oitc_wins: mockStat(player.name, 7, 18),
      sumo_wins: mockStat(player.name, 8, 24),
      spleef_deaths: mockStat(player.name, 25, 22),
      spleef_wins: mockStat(player.name, 11, 16),
      lms_wins: mockStat(player.name, 13, 9),
      blockparty_wins: mockStat(player.name, 17, 14),
      parkour_wins: mockStat(player.name, 19, 11),
    },
    awards: PLAYER_AWARDS[player.name] ?? [],
    featuredAward: PLAYER_AWARDS[player.name]?.[0] ?? null,
  })
}

export function getTeam(tag: string, season?: number): Promise<TeamProfile | null> {
  if (API_BASE) {
    return apiClient
      .get<TeamProfile>(`/api/teams/${encodeURIComponent(tag)}${seasonQuery(season)}`)
      .catch((error) => {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      })
  }
  const sorted = TEAMS.slice().sort((a, b) => b.points - a.points)
  const team = sorted.find((entry) => entry.tag.toLowerCase() === tag.toLowerCase())
  if (!team) return delay(null)
  const roleOrder = { LEADER: 0, CAPTAIN: 1, MEMBER: 2, RECRUIT: 3 } as const
  const members = PLAYERS.filter((player) => player.team === team.tag)
    .sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || b.kills - a.kills)
    .map((player) => ({ name: player.name, role: player.role }))
  return delay({
    name: team.name,
    tag: team.tag,
    points: team.points,
    kills: team.kills,
    deaths: team.deaths,
    kothWins: team.kothWins,
    maxMembers: team.maxMembers,
    members,
    rank: sorted.indexOf(team) + 1,
    founded: team.founded,
    awards: TEAM_AWARDS[team.tag] ?? [],
  })
}

export function getNews(): Promise<NewsPost[]> {
  const indexed = NEWS.map((post, index) => ({ post, index }))
  indexed.sort((a, b) => (a.post.date === b.post.date ? a.index - b.index : a.post.date < b.post.date ? 1 : -1))
  return Promise.resolve(indexed.map((entry) => entry.post))
}

export function getNewsPost(slug: string): Promise<NewsPost | null> {
  return Promise.resolve(NEWS.find((post) => post.slug === slug) ?? null)
}
