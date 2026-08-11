import { config } from '../config.js'
import type { LeaderboardsResponse, MetricBoardResponse, TeamRowResponse } from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import type { NetworkCoreRepository } from '../repositories/networkcore-repository.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { TeamRepository } from '../repositories/team-repository.js'
import type { PublicPlayerDocument } from '../types.js'
import { TeamService, TeamTrendTracker } from './team-service.js'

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

export class LeaderboardService {
  private readonly cache = new AsyncCache<unknown>(config.cacheMaxEntries)
  private readonly trends = new TeamTrendTracker(config.trendWindowMs)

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
    return this.cache.get(`board:${metric}:${limit}`, config.leaderboardCacheMs, async () => {
      const docs = await this.players.topBy(field, limit)
      return {
        metric,
        updatedAt: Date.now(),
        rows: docs.map((doc, index) => ({ rank: index + 1, name: doc.name || doc._id, uuid: doc._id, value: valueOf(doc, field) })),
      }
    }) as Promise<MetricBoardResponse>
  }

  async all(): Promise<LeaderboardsResponse> {
    return this.cache.get('boards:all', config.leaderboardCacheMs, async () => {
      const [killsDocs, streakDocs, teams, votes] = await Promise.all([
        this.players.topBy('kills', 10),
        this.players.topBy('bestStreak', 10),
        this.teams.top(10),
        this.players.monthlyVotes(),
      ])
      const rankedTeams = teams.map((team, index) => ({
        tag: (team.tag || team.name || team._id || '').toString(),
        rank: index + 1,
      }))
      const trendMap = this.trends.apply(rankedTeams)
      const teamRows = await Promise.all(
        teams.map((team, index) => {
          const key = (team.tag || team.name || team._id || '').toString().trim().toLowerCase()
          return this.teamService.row(team, index + 1, trendMap.get(key) || 'flat')
        }),
      )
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
    }) as Promise<LeaderboardsResponse>
  }
}
