import { config } from '../config.js'
import type { LeaderboardsResponse, MetricBoardResponse, TeamRowResponse } from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import type { NetworkCoreRepository } from '../repositories/networkcore-repository.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { TeamRepository } from '../repositories/team-repository.js'
import type { PublicPlayerDocument } from '../types.js'
import { RankTrendTracker, TeamService } from './team-service.js'

const metricFields: Record<string, keyof PublicPlayerDocument> = {
  kills: 'kills',
  killstreaks: 'bestStreak',
  assists: 'assists',
  duels: 'duelWins',
  bounties: 'totalBountyEarned',
}

function valueOf(doc: PublicPlayerDocument, field: keyof PublicPlayerDocument): number {
  const value = doc[field]
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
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
  private readonly teamTrends = new RankTrendTracker(config.trendWindowMs)
  private readonly killTrends = new RankTrendTracker(config.trendWindowMs)
  private readonly streakTrends = new RankTrendTracker(config.trendWindowMs)

  constructor(
    private readonly players: PlayerRepository,
    private readonly teams: TeamRepository,
    private readonly teamService: TeamService,
    private readonly networkcore: NetworkCoreRepository,
  ) {}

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

    const field = metricFields[metric]
    if (!field) return null
    const payload = (await this.cache.get(`board:${metric}:${limit}`, config.leaderboardCacheMs, async () => {
      const docs = await this.players.topBy(field, limit)
      return {
        metric,
        updatedAt: Date.now(),
        rows: docs.map((doc, index) => ({ rank: index + 1, name: doc.name || doc._id, uuid: doc._id, value: valueOf(doc, field) })),
      }
    })) as MetricBoardResponse
    if (metric === 'kills') {
      return { ...payload, rows: paintTrends(this.killTrends, payload.rows, (row) => row.uuid || row.name) }
    }
    if (metric === 'killstreaks') {
      return { ...payload, rows: paintTrends(this.streakTrends, payload.rows, (row) => row.uuid || row.name) }
    }
    return payload
  }

  async all(): Promise<LeaderboardsResponse> {
    const payload = (await this.cache.get('boards:all', config.leaderboardCacheMs, async () => {
      const [killsDocs, streakDocs, teams, votes] = await Promise.all([
        this.players.topBy('kills', 10),
        this.players.topBy('bestStreak', 10),
        this.teams.top(10),
        this.players.monthlyVotes(),
      ])
      const teamRows = await Promise.all(teams.map((team, index) => this.teamService.row(team, index + 1, 'flat')))
      const voteRows = Object.entries(votes?.players || {})
        .map(([uuid, entry]) => ({ uuid, name: entry.name || uuid, votes: Math.max(0, Math.trunc(entry.count || 0)) }))
        .filter((entry) => entry.votes > 0)
        .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name))
        .slice(0, 10)
        .map((entry, index) => ({ ...entry, rank: index + 1 }))
      return {
        updatedAt: Date.now(),
        teams: teamRows.filter((row): row is TeamRowResponse => row !== null),
        votes: voteRows,
        kills: killsDocs.map((doc, index) => ({ rank: index + 1, name: doc.name || doc._id, uuid: doc._id, value: valueOf(doc, 'kills') })),
        killstreaks: streakDocs.map((doc, index) => ({ rank: index + 1, name: doc.name || doc._id, uuid: doc._id, value: valueOf(doc, 'bestStreak') })),
      }
    })) as LeaderboardsResponse

    return {
      ...payload,
      teams: paintTrends(this.teamTrends, payload.teams, (team) => team.tag),
      kills: paintTrends(this.killTrends, payload.kills, (row) => row.uuid || row.name),
      killstreaks: paintTrends(this.streakTrends, payload.killstreaks, (row) => row.uuid || row.name),
    }
  }
}
