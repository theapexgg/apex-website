import { config } from '../config.js'
import type { TeamProfileResponse, TeamRowResponse } from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import { orderAwards, type AwardsRepository } from '../repositories/awards-repository.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { TeamPageRepository } from '../repositories/team-page-repository.js'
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

type RankTrendState = {
  settledRank: number
  movedAt: number | null
}

/**
 * Rank movement arrows for Team Top / kills / killstreaks.
 * Remembers each entry's last settled rank and keeps ▲/▼ for `windowMs`
 * after the move is first observed.
 */
export class RankTrendTracker {
  private readonly state = new Map<string, RankTrendState>()

  constructor(private readonly windowMs: number) {}

  apply(rows: Array<{ key: string; rank: number }>, now = Date.now()): Map<string, Trend> {
    const normalized = rows
      .map((row) => ({
        key: row.key.trim().toLowerCase(),
        rank: row.rank,
      }))
      .filter((row) => row.key.length > 0)

    const seen = new Set<string>()
    const trends = new Map<string, Trend>()

    for (const row of normalized) {
      seen.add(row.key)
      const current = this.state.get(row.key)

      if (!current) {
        this.state.set(row.key, { settledRank: row.rank, movedAt: null })
        trends.set(row.key, 'flat')
        continue
      }

      if (row.rank === current.settledRank) {
        current.movedAt = null
        trends.set(row.key, 'flat')
        continue
      }

      if (current.movedAt === null) current.movedAt = now

      if (now - current.movedAt >= this.windowMs) {
        current.settledRank = row.rank
        current.movedAt = null
        trends.set(row.key, 'flat')
        continue
      }

      trends.set(row.key, row.rank < current.settledRank ? 'up' : 'down')
    }

    for (const key of this.state.keys()) {
      if (!seen.has(key)) this.state.delete(key)
    }

    return trends
  }
}

export class TeamService {
  private readonly cache = new AsyncCache<unknown>(config.cacheMaxEntries)

  constructor(
    private readonly teams: TeamRepository,
    private readonly players: PlayerRepository,
    private readonly awards: AwardsRepository,
    private readonly teamPages: TeamPageRepository,
  ) {}

  async profile(tag: string): Promise<TeamProfileResponse | null> {
    return this.cache.get(`team:${tag.toLowerCase()}`, config.teamCacheMs, async () => {
      const team = await this.teams.findByTag(tag)
      const name = team?.name?.trim()
      if (!team || !name) return null
      const resolvedTag = (team.tag?.trim() || name).trim()
      const membersMap = team.members || {}
      const names = await this.players.namesByUuid(Object.keys(membersMap))
      const members = Object.entries(membersMap)
        .map(([uuid, role]) => ({ uuid, name: names.get(uuid) || uuid, role }))
        .sort((a, b) => (roleOrder[a.role] ?? 9) - (roleOrder[b.role] ?? 9) || a.name.localeCompare(b.name))
      const founded = iso(team.createdAt)
      const updatedAt = intValue(team.publicUpdatedAt)
      const page = await this.teamPages.findByTag(resolvedTag)
      const rawAwards = await this.awards.forTeam(resolvedTag, team.awards)
      const ordered = orderAwards(rawAwards, undefined, page?.featuredAwardId)
      const response: TeamProfileResponse = {
        name,
        tag: resolvedTag,
        points: Math.round(numberValue(team.points)),
        kills: intValue(team.kills),
        deaths: intValue(team.deaths),
        kothWins: intValue(team.kothWins),
        maxMembers: intValue(team.maxMembers) || 8,
        members: members.map(({ name: memberName, uuid, role }) => ({
          name: memberName,
          uuid,
          role: role === 'RECRUIT' ? 'MEMBER' : role,
        })),
        rank: await this.teams.rank(numberValue(team.points)),
        awards: ordered.featured ? [ordered.featured, ...ordered.awards] : ordered.awards,
        featuredAward: ordered.featured,
        ...(page
          ? {
              page: {
                ...(page.backgroundUrl ? { backgroundUrl: page.backgroundUrl } : {}),
                ...(page.motd ? { motd: page.motd } : {}),
                ...(page.featuredAwardId ? { featuredAwardId: page.featuredAwardId } : {}),
              },
            }
          : {}),
        ...(founded ? { founded } : {}),
        ...(updatedAt > 0 ? { updatedAt } : {}),
      }
      return response
    }) as Promise<TeamProfileResponse | null>
  }

  invalidateTeamCache(tag: string): void {
    this.cache.delete(`team:${tag.toLowerCase()}`)
  }

  async row(team: PublicClanDocument, rank: number, trend: Trend): Promise<TeamRowResponse | null> {
    const name = team.name?.trim()
    if (!name) return null
    const tag = (team.tag?.trim() || name).trim()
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
      name,
      tag,
      members: uuids.length,
      maxMembers: intValue(team.maxMembers) || 8,
      points: Math.round(numberValue(team.points)),
      trend,
      ...(leader ? { leader } : {}),
      ...(leaderUuid ? { leaderUuid } : {}),
      membersPreview,
    }
  }
}
