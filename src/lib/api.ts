/**
 * Data access layer. While API_BASE is empty every function resolves from the
 * bundled mock data (with a tiny delay so loading skeletons are exercised).
 * Once apex-api is live, set API_BASE in src/config.ts and these become real
 * HTTP calls — response shapes are identical by design.
 */

import { API_BASE } from '../config'
import type {
  Leaderboards,
  NewsPost,
  PlayerProfile,
  PlayerSummary,
  StatRow,
  TeamProfile,
  TeamRow,
  VoteRow,
} from '../types'
import { PLAYERS, PLAYER_AWARDS } from '../data/players'
import { TEAMS, TEAM_AWARDS } from '../data/teams'
import { NEWS } from '../data/news'
import { STAFF } from '../data/staff'

const MOCK_DELAY_MS = 250

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), MOCK_DELAY_MS))
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`)
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`)
  return res.json() as Promise<T>
}

// ── Leaderboards ────────────────────────────────────────────────────────────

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

  const byVotes = PLAYERS.slice().sort((a, b) => b.monthlyVotes - a.monthlyVotes)
  const votes: VoteRow[] = byVotes.slice(0, 10).map((p, i) => ({
    rank: i + 1,
    name: p.name,
    votes: p.monthlyVotes,
  }))

  const byKills = PLAYERS.slice().sort((a, b) => b.kills - a.kills)
  const kills: StatRow[] = byKills.slice(0, 10).map((p, i) => ({
    rank: i + 1,
    name: p.name,
    value: p.kills,
  }))

  const byStreak = PLAYERS.slice().sort((a, b) => b.bestStreak - a.bestStreak)
  const killstreaks: StatRow[] = byStreak.slice(0, 10).map((p, i) => ({
    rank: i + 1,
    name: p.name,
    value: p.bestStreak,
  }))

  return { updatedAt: Date.now(), teams, votes, kills, killstreaks }
}

export function getLeaderboards(): Promise<Leaderboards> {
  if (API_BASE) return fetchJson<Leaderboards>('/api/leaderboards')
  return delay(mockLeaderboards())
}

// ── Players ─────────────────────────────────────────────────────────────────

export function searchPlayers(query: string, limit = 8): Promise<PlayerSummary[]> {
  if (API_BASE) {
    return fetchJson<{ results: PlayerSummary[] }>(
      `/api/players/search?q=${encodeURIComponent(query)}&limit=${limit}`,
    ).then((r) => r.results)
  }
  const q = query.trim().toLowerCase()
  if (!q) return Promise.resolve([])
  const results = PLAYERS.filter((p) => p.name.toLowerCase().includes(q))
    .slice(0, limit)
    .map((p) => ({ name: p.name }))
  return delay(results)
}

export function getPlayer(name: string): Promise<PlayerProfile | null> {
  if (API_BASE) {
    return fetchJson<PlayerProfile>(`/api/players/${encodeURIComponent(name)}`).catch(() => null)
  }
  const p = PLAYERS.find((x) => x.name.toLowerCase() === name.toLowerCase())
  if (!p) return delay(null)

  const rankIn = (sorted: typeof PLAYERS) =>
    sorted.findIndex((x) => x.name === p.name) + 1 || undefined

  const team = p.team ? TEAMS.find((t) => t.tag === p.team) ?? null : null
  const profile: PlayerProfile = {
    name: p.name,
    kills: p.kills,
    deaths: p.deaths,
    kdr: p.deaths === 0 ? p.kills : p.kills / p.deaths,
    streak: p.streak,
    bestStreak: p.bestStreak,
    targetKills: p.targetKills,
    playtimeSeconds: p.playtimeSeconds,
    clan: team ? { name: team.name, tag: team.tag, role: p.role } : null,
    monthlyVotes: p.monthlyVotes,
    ranks: {
      kills: rankIn(PLAYERS.slice().sort((a, b) => b.kills - a.kills)),
      killstreaks: rankIn(PLAYERS.slice().sort((a, b) => b.bestStreak - a.bestStreak)),
      votes: rankIn(PLAYERS.slice().sort((a, b) => b.monthlyVotes - a.monthlyVotes)),
    },
    firstJoin: p.firstJoin,
    staffRole: STAFF.find((s) => s.name.toLowerCase() === p.name.toLowerCase())?.role,
    awards: PLAYER_AWARDS[p.name] ?? [],
  }
  return delay(profile)
}

// ── Teams ───────────────────────────────────────────────────────────────────

export function getTeam(tag: string): Promise<TeamProfile | null> {
  if (API_BASE) {
    return fetchJson<TeamProfile>(`/api/teams/${encodeURIComponent(tag)}`).catch(() => null)
  }
  const sorted = TEAMS.slice().sort((a, b) => b.points - a.points)
  const t = sorted.find((x) => x.tag.toLowerCase() === tag.toLowerCase())
  if (!t) return delay(null)

  const roleOrder = { LEADER: 0, CAPTAIN: 1, MEMBER: 2 } as const
  const members = PLAYERS.filter((p) => p.team === t.tag)
    .sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || b.kills - a.kills)
    .map((p) => ({ name: p.name, role: p.role }))

  const profile: TeamProfile = {
    name: t.name,
    tag: t.tag,
    points: t.points,
    kills: t.kills,
    deaths: t.deaths,
    kothWins: t.kothWins,
    maxMembers: t.maxMembers,
    members,
    rank: sorted.indexOf(t) + 1,
    founded: t.founded,
    awards: TEAM_AWARDS[t.tag] ?? [],
  }
  return delay(profile)
}

// ── News ────────────────────────────────────────────────────────────────────

export function getNews(): Promise<NewsPost[]> {
  // Newest first; equal dates keep authored order (featured post stays first).
  const indexed = NEWS.map((post, i) => ({ post, i }))
  indexed.sort((a, b) => (a.post.date === b.post.date ? a.i - b.i : a.post.date < b.post.date ? 1 : -1))
  return Promise.resolve(indexed.map((x) => x.post))
}

export function getNewsPost(slug: string): Promise<NewsPost | null> {
  return Promise.resolve(NEWS.find((n) => n.slug === slug) ?? null)
}
