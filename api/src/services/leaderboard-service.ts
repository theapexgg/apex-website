import { config } from '../config.js'
import type { LeaderboardsResponse, MetricBoardResponse, StatRowResponse, TeamRowResponse } from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import {
  emptyPlayerBoards,
  isPlayerFieldMetric,
  isPlayerStatMetric,
  KDR_MIN_KILLS,
  PLAYER_FIELD_METRICS,
  PLAYER_STAT_METRICS,
  statValue,
  type PlayerBoardMetric,
} from '../leaderboard-metrics.js'
import type { NetworkCoreRepository } from '../repositories/networkcore-repository.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { TeamRepository } from '../repositories/team-repository.js'
import type { PublicClanDocument, PublicPlayerDocument } from '../types.js'
import { RankTrendTracker, TeamService } from './team-service.js'

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function fieldValue(doc: PublicPlayerDocument, field: keyof PublicPlayerDocument): number {
  return numberValue(doc[field])
}

function toPlayerRow(doc: PublicPlayerDocument, index: number, value: number): StatRowResponse {
  return {
    rank: index + 1,
    name: doc.name || doc._id,
    uuid: doc._id,
    value,
  }
}

function paintTrends<T extends { rank: number }>(
  tracker: RankTrendTracker,
  rows: T[],
  keyOf: (row: T) => string,
): Array<T & { trend: 'up' | 'down' | 'flat' }> {
  const trendMap = tracker.apply(rows.map((row) => ({ key: keyOf(row), rank: row.rank })))
  return rows.map((row) => ({
    ...row,
    trend: trendMap.get(keyOf(row).trim().toLowerCase()) || 'flat',
  }))
}

export class LeaderboardService {
  private readonly cache = new AsyncCache<unknown>(config.cacheMaxEntries)
  private readonly trends = new Map<string, RankTrendTracker>()

  constructor(
    private readonly players: PlayerRepository,
    private readonly teams: TeamRepository,
    private readonly teamService: TeamService,
    private readonly networkcore: NetworkCoreRepository,
  ) {}

  private tracker(key: string): RankTrendTracker {
    const existing = this.trends.get(key)
    if (existing) return existing
    const created = new RankTrendTracker(config.trendWindowMs)
    this.trends.set(key, created)
    return created
  }

  async board(metric: string, limit: number): Promise<MetricBoardResponse | null> {
    if (metric === 'xp') {
      return this.cache.get(`board:xp:${limit}`, config.leaderboardCacheMs, async () => {
        const rows = await this.networkcore.topByProfileXp(limit)
        return {
          metric: 'xp',
          updatedAt: Date.now(),
          rows: rows.map((row, index) => ({
            rank: index + 1,
            name: row.name,
            uuid: row.uuid,
            value: row.value,
          })),
        }
      }) as Promise<MetricBoardResponse>
    }
    if (metric === 'playtime') {
      return this.cache.get(`board:playtime:${limit}`, config.leaderboardCacheMs, async () => {
        const rows = await this.networkcore.topByPlaytime(limit)
        return {
          metric: 'playtime',
          updatedAt: Date.now(),
          rows: rows.map((row, index) => ({
            rank: index + 1,
            name: row.name,
            uuid: row.uuid,
            value: row.value,
          })),
        }
      }) as Promise<MetricBoardResponse>
    }
    if (metric === 'kdr') {
      return this.cache.get(`board:kdr:${limit}`, config.leaderboardCacheMs, async () => {
        const rows = await this.players.topByKdr(limit, KDR_MIN_KILLS)
        return {
          metric: 'kdr',
          updatedAt: Date.now(),
          rows: rows.map((row, index) => toPlayerRow(row.player, index, row.kdr)),
        }
      }) as Promise<MetricBoardResponse>
    }
    if (isPlayerStatMetric(metric)) {
      return this.cache.get(`board:${metric}:${limit}`, config.leaderboardCacheMs, async () => {
        const docs = await this.players.topByStat(metric, limit)
        return {
          metric,
          updatedAt: Date.now(),
          rows: docs.map((doc, index) => toPlayerRow(doc, index, statValue(doc, metric))),
        }
      }) as Promise<MetricBoardResponse>
    }
    if (!isPlayerFieldMetric(metric)) return null
    const field = PLAYER_FIELD_METRICS[metric]
    const payload = (await this.cache.get(`board:${metric}:${limit}`, config.leaderboardCacheMs, async () => {
      const docs = await this.players.topBy(field, limit)
      return {
        metric,
        updatedAt: Date.now(),
        rows: docs.map((doc, index) => toPlayerRow(doc, index, fieldValue(doc, field))),
      }
    })) as MetricBoardResponse
    return {
      ...payload,
      rows: paintTrends(this.tracker(metric), payload.rows, (row) => row.uuid || row.name),
    }
  }

  async all(): Promise<LeaderboardsResponse> {
    const payload = (await this.cache.get('boards:all', config.leaderboardCacheMs, async () => {
      const fieldKeys = Object.keys(PLAYER_FIELD_METRICS) as Array<keyof typeof PLAYER_FIELD_METRICS>
      const [
        fieldEntries,
        statEntries,
        kdrRows,
        teams,
        teamKillDocs,
        teamKothDocs,
        votes,
      ] = await Promise.all([
        Promise.all(
          fieldKeys.map(async (metric) => {
            const field = PLAYER_FIELD_METRICS[metric]
            const docs = await this.players.topBy(field, 10)
            return [metric, docs] as const
          }),
        ),
        Promise.all(
          PLAYER_STAT_METRICS.map(async (metric) => {
            const docs = await this.players.topByStat(metric, 10)
            return [metric, docs] as const
          }),
        ),
        this.players.topByKdr(10, KDR_MIN_KILLS),
        this.teams.top(10),
        this.teams.topBy('kills', 10),
        this.teams.topBy('kothWins', 10),
        this.players.monthlyVotes(),
      ])

      const players = emptyPlayerBoards<StatRowResponse>()
      for (const [metric, docs] of fieldEntries) {
        const field = PLAYER_FIELD_METRICS[metric]
        players[metric] = docs.map((doc, index) => toPlayerRow(doc, index, fieldValue(doc, field)))
      }
      for (const [metric, docs] of statEntries) {
        players[metric] = docs.map((doc, index) => toPlayerRow(doc, index, statValue(doc, metric)))
      }
      players.kdr = kdrRows.map((row, index) => toPlayerRow(row.player, index, row.kdr))

      const voteRows = Object.entries(votes?.players || {})
        .map(([uuid, entry]) => ({ uuid, name: entry.name || uuid, votes: Math.max(0, Math.trunc(entry.count || 0)) }))
        .filter((entry) => entry.votes > 0)
        .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name))
        .slice(0, 10)
        .map((entry, index) => ({ ...entry, rank: index + 1 }))

      const [teamRows, teamKills, teamKoth] = await Promise.all([
        this.mapTeams(teams),
        this.mapTeams(teamKillDocs, (team) => Math.max(0, Math.trunc(numberValue(team.kills)))),
        this.mapTeams(teamKothDocs, (team) => Math.max(0, Math.trunc(numberValue(team.kothWins)))),
      ])

      return {
        updatedAt: Date.now(),
        teams: teamRows,
        teamKills,
        teamKoth,
        votes: voteRows,
        kills: players.kills,
        killstreaks: players.killstreaks,
        players,
      }
    })) as LeaderboardsResponse

    const paintedPlayers = {} as Record<PlayerBoardMetric, StatRowResponse[]>
    for (const key of Object.keys(payload.players) as PlayerBoardMetric[]) {
      paintedPlayers[key] = paintTrends(this.tracker(key), payload.players[key] || [], (row) => row.uuid || row.name)
    }

    return {
      ...payload,
      teams: paintTrends(this.tracker('teams'), payload.teams, (team) => team.tag),
      teamKills: paintTrends(this.tracker('teamKills'), payload.teamKills, (team) => team.tag),
      teamKoth: paintTrends(this.tracker('teamKoth'), payload.teamKoth, (team) => team.tag),
      kills: paintedPlayers.kills ?? payload.kills,
      killstreaks: paintedPlayers.killstreaks ?? payload.killstreaks,
      players: paintedPlayers,
    }
  }

  private async mapTeams(
    teams: PublicClanDocument[],
    valueOf?: (team: PublicClanDocument) => number,
  ): Promise<TeamRowResponse[]> {
    const rows: TeamRowResponse[] = []
    for (let index = 0; index < teams.length; index++) {
      const team = teams[index]
      if (!team) continue
      const row = await this.teamService.row(team, index + 1, 'flat')
      if (!row) continue
      rows.push(valueOf ? { ...row, points: valueOf(team) } : row)
    }
    return rows.map((row, index) => ({ ...row, rank: index + 1 }))
  }
}
