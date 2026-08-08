import { config } from '../config.js'
import type { TeamProfileResponse, TeamRowResponse } from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { TeamRepository } from '../repositories/team-repository.js'
import type { PublicClanDocument, Trend } from '../types.js'

const roleOrder: Record<string, number> = { LEADER: 0, CAPTAIN: 1, MEMBER: 2, RECRUIT: 3 }

function intValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function iso(value: unknown): string | undefined {
  if (typeof value !== 'number' || value <= 0) return undefined
  return new Date(value).toISOString()
}

export class TeamTrendTracker {
  private previous = new Map<string, number>()

  apply(rows: Array<{ tag: string; rank: number }>): Map<string, Trend> {
    const next = new Map<string, number>()
    const trends = new Map<string, Trend>()
    for (const row of rows) {
      const before = this.previous.get(row.tag.toLowerCase())
      trends.set(row.tag, before === undefined ? 'flat' : row.rank < before ? 'up' : row.rank > before ? 'down' : 'flat')
      next.set(row.tag.toLowerCase(), row.rank)
    }
    this.previous = next
    return trends
  }
}

export class TeamService {
  private readonly cache = new AsyncCache<unknown>(config.cacheMaxEntries)

  constructor(private readonly teams: TeamRepository, private readonly players: PlayerRepository) {}

  async profile(tag: string): Promise<TeamProfileResponse | null> {
    return this.cache.get(`team:${tag.toLowerCase()}`, config.teamCacheMs, async () => {
      const team = await this.teams.findByTag(tag)
      if (!team || !team.name || !team.tag) return null
      const membersMap = team.members || {}
      const names = await this.players.namesByUuid(Object.keys(membersMap))
      const members = Object.entries(membersMap)
        .map(([uuid, role]) => ({ uuid, name: names.get(uuid) || uuid, role }))
        .sort((a, b) => (roleOrder[a.role] ?? 9) - (roleOrder[b.role] ?? 9) || a.name.localeCompare(b.name))
      const founded = iso(team.createdAt)
      const updatedAt = intValue(team.publicUpdatedAt)
      const response: TeamProfileResponse = {
        name: team.name,
        tag: team.tag,
        points: numberValue(team.points),
        kills: intValue(team.kills),
        deaths: intValue(team.deaths),
        kothWins: intValue(team.kothWins),
        maxMembers: intValue(team.maxMembers) || 8,
        members: members.map(({ name, role }) => ({ name, role })),
        rank: await this.teams.rank(numberValue(team.points)),
        awards: [],
        ...(founded ? { founded } : {}),
        ...(updatedAt > 0 ? { updatedAt } : {}),
      }
      return response
    }) as Promise<TeamProfileResponse | null>
  }

  async row(team: PublicClanDocument, rank: number, trend: Trend): Promise<TeamRowResponse | null> {
    if (!team.name || !team.tag) return null
    const membersMap = team.members || {}
    const uuids = Object.keys(membersMap)
    const names = await this.players.namesByUuid(uuids)
    const leaderUuid = team.leader || uuids.find((uuid) => membersMap[uuid] === 'LEADER')
    const leader = leaderUuid ? names.get(leaderUuid) : undefined
    const membersPreview = uuids
      .sort((a, b) => (roleOrder[membersMap[a] || ''] ?? 9) - (roleOrder[membersMap[b] || ''] ?? 9))
      .map((uuid) => names.get(uuid) || uuid)
      .slice(0, 4)
    return {
      rank,
      name: team.name,
      tag: team.tag,
      members: uuids.length,
      maxMembers: intValue(team.maxMembers) || 8,
      points: numberValue(team.points),
      trend,
      ...(leader ? { leader } : {}),
      membersPreview,
    }
  }
}
