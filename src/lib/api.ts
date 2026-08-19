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

  const votes: VoteRow[] = PLAYERS.slice()
    .sort((a, b) => b.monthlyVotes - a.monthlyVotes)
    .slice(0, 10)
    .map((p, i) => ({ rank: i + 1, name: p.name, votes: p.monthlyVotes }))

  const sampleTrend = (i: number): Trend => (i % 3 === 1 ? 'up' : i % 3 === 2 ? 'down' : 'flat')

  const kills: StatRow[] = PLAYERS.slice()
    .sort((a, b) => b.kills - a.kills)
    .slice(0, 10)
    .map((p, i) => ({ rank: i + 1, name: p.name, value: p.kills, trend: sampleTrend(i) }))

  const killstreaks: StatRow[] = PLAYERS.slice()
    .sort((a, b) => b.bestStreak - a.bestStreak)
    .slice(0, 10)
    .map((p, i) => ({ rank: i + 1, name: p.name, value: p.bestStreak, trend: sampleTrend(i + 1) }))

  return { updatedAt: Date.now(), teams, votes, kills, killstreaks }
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
  return delay({
    name: player.name,
    kills: player.kills,
    deaths: player.deaths,
    assists: 0,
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
    },
    firstJoin: player.firstJoin,
    presence: {
      state: 'offline',
      server: 'hub',
      lastSeenAt: new Date(Date.now() - 1000 * 60 * 37).toISOString(),
    },
    networkRank: { id: 'apex', label: 'APEX', weight: 100 },
    profile: { xp: 0 },
    duels: { wins: 0, losses: 0, winRate: 0 },
    bounties: { current: 0, totalEarned: 0, claimed: 0 },
    modeStats: {},
    awards: PLAYER_AWARDS[player.name] ?? [],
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
