import type { Collection } from 'mongodb'
import { config } from '../config.js'
import type {
  LeaderboardsResponse,
  PlayerProfileResponse,
  StatRowResponse,
  TeamProfileResponse,
  TeamRowResponse,
  VoteRowResponse,
} from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import type { MongoDatabase } from '../database/mongo.js'
import {
  computeKdr,
  emptyPlayerBoards,
  KDR_MIN_KILLS,
  PLAYER_FIELD_METRICS,
  PLAYER_STAT_METRICS,
  type PlayerBoardMetric,
} from '../leaderboard-metrics.js'

export interface SeasonsResponse {
  current: number
  available: number[]
  archived: number[]
}

type ArchiveDoc = {
  _id?: string
  seasonNumber?: number
  archivedAt?: Date | string
  clans?: Array<Record<string, unknown>>
  teamTop?: Array<Record<string, unknown>>
  players?: Array<Record<string, unknown>>
  playerTop?: {
    kills?: Array<Record<string, unknown>>
    bestStreak?: Array<Record<string, unknown>>
  }
  votes?: {
    top?: Array<Record<string, unknown>>
    players?: Record<string, { name?: string; count?: number }>
  }
}

function intValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

type SeasonMetaDocument = {
  _id: string
  currentSeason?: number
  number?: number
}

export class SeasonService {
  private readonly cache = new AsyncCache<unknown>(config.cacheMaxEntries)

  constructor(private readonly mongo: MongoDatabase) {}

  private meta(): Collection<SeasonMetaDocument> {
    return this.mongo.db().collection<SeasonMetaDocument>('server_meta')
  }

  private archives(): Collection<ArchiveDoc> {
    return this.mongo.db().collection<ArchiveDoc>('season_archives')
  }

  async list(): Promise<SeasonsResponse> {
    return this.cache.get('seasons:list', config.leaderboardCacheMs, async () => {
      const meta = await this.meta().findOne({ _id: 'season' })
      const archiveDocs = await this.archives()
        .find({}, { projection: { seasonNumber: 1 } })
        .toArray()
      const archived = archiveDocs
        .map((doc) => intValue(doc.seasonNumber))
        .filter((n) => n > 0)
        .sort((a, b) => a - b)
      const fromMeta = intValue(meta?.currentSeason)
      const resolvedCurrent = fromMeta || (archived.length ? Math.max(...archived) + 1 : 2)
      const available = Array.from(new Set([...archived, resolvedCurrent])).sort((a, b) => a - b)
      return { current: resolvedCurrent, available, archived }
    }) as Promise<SeasonsResponse>
  }

  async resolveSeason(requested: number | null): Promise<{ season: number; current: number; isLive: boolean }> {
    const seasons = await this.list()
    const season = requested && requested > 0 ? requested : seasons.current
    return { season, current: seasons.current, isLive: season === seasons.current }
  }

  async archiveLeaderboards(season: number): Promise<LeaderboardsResponse | null> {
    return this.cache.get(`archive:boards:${season}`, config.leaderboardCacheMs, async () => {
      const doc = await this.findArchive(season)
      if (!doc) return null
      const teams = this.mapTeamTop(doc, (row) => numberValue(row.points))
      const teamKills = this.mapTeamTop(doc, (row) => intValue(row.kills))
      const teamKoth = this.mapTeamTop(doc, (row) => intValue(row.kothWins))
      const players = this.mapArchivePlayerBoards(doc)
      const kills = this.mapStatTop(doc.playerTop?.kills)
      const killstreaks = this.mapStatTop(doc.playerTop?.bestStreak)
      if (kills.length) players.kills = kills
      if (killstreaks.length) players.killstreaks = killstreaks
      const votes = this.mapVotes(doc)
      return {
        updatedAt: this.archiveUpdatedAt(doc),
        teams,
        teamKills,
        teamKoth,
        votes,
        kills: players.kills,
        killstreaks: players.killstreaks,
        players,
      }
    }) as Promise<LeaderboardsResponse | null>
  }

  async archiveTeam(season: number, tag: string): Promise<TeamProfileResponse | null> {
    return this.cache.get(`archive:team:${season}:${tag.toLowerCase()}`, config.teamCacheMs, async () => {
      const doc = await this.findArchive(season)
      if (!doc?.clans?.length) return null
      const needle = tag.toLowerCase()
      const clan = doc.clans.find((entry) => {
        const name = text(entry.name).toLowerCase()
        const clanTag = text(entry.tag).toLowerCase()
        return name === needle || clanTag === needle
      })
      if (!clan) return null
      const membersRaw = Array.isArray(clan.members) ? clan.members : []
      const members = membersRaw
        .map((m) => {
          const row = m as Record<string, unknown>
          return {
            name: text(row.name) || text(row.uuid) || 'Unknown',
            role: text(row.role) === 'RECRUIT' ? 'MEMBER' : text(row.role) || 'MEMBER',
          }
        })
        .sort((a, b) => roleOrder(a.role) - roleOrder(b.role) || a.name.localeCompare(b.name))
      const points = Math.round(numberValue(clan.points))
      const teamTop = Array.isArray(doc.teamTop) ? doc.teamTop : []
      const ranked = teamTop.findIndex((row) => {
        const name = text(row.name).toLowerCase()
        const clanTag = text(row.tag).toLowerCase()
        return name === needle || clanTag === needle
      })
      return {
        name: text(clan.name) || tag,
        tag: text(clan.tag) || text(clan.name) || tag,
        points,
        kills: intValue(clan.kills),
        deaths: intValue(clan.deaths),
        kothWins: intValue(clan.kothWins),
        maxMembers: intValue(clan.maxMembers) || 8,
        members,
        rank: ranked >= 0 ? ranked + 1 : 0,
        awards: [],
        updatedAt: this.archiveUpdatedAt(doc),
      }
    }) as Promise<TeamProfileResponse | null>
  }

  async archivePlayer(season: number, name: string): Promise<PlayerProfileResponse | null> {
    return this.cache.get(`archive:player:${season}:${name.toLowerCase()}`, config.playerCacheMs, async () => {
      const doc = await this.findArchive(season)
      if (!doc?.players?.length) return null
      const needle = name.toLowerCase()
      const player = doc.players.find((entry) => text(entry.name).toLowerCase() === needle)
      if (!player) return null
      const kills = intValue(player.kills)
      const deaths = intValue(player.deaths)
      const clan = this.findPlayerClan(doc, text(player.uuid), text(player.name))
      return {
        name: text(player.name) || name,
        uuid: text(player.uuid),
        kills,
        deaths,
        assists: intValue(player.assists),
        kdr: deaths === 0 ? kills : kills / deaths,
        streak: intValue(player.streak),
        bestStreak: intValue(player.bestStreak),
        targetKills: 0,
        playtimeSeconds: intValue(player.playtimeSeconds),
        clan,
        monthlyVotes: 0,
        ranks: {},
        profile: { xp: intValue(player.profileXp) },
        duels: {
          wins: intValue(player.duelWins),
          losses: intValue(player.duelLosses),
          winRate: 0,
        },
        bounties: { current: 0, totalEarned: 0, claimed: 0 },
        modeStats: {},
        awards: [],
        updatedAt: this.archiveUpdatedAt(doc),
      }
    }) as Promise<PlayerProfileResponse | null>
  }

  private async findArchive(season: number): Promise<ArchiveDoc | null> {
    return this.archives().findOne({
      $or: [{ _id: `season-${season}` }, { seasonNumber: season }],
    })
  }

  private archiveUpdatedAt(doc: ArchiveDoc): number {
    if (doc.archivedAt instanceof Date) return doc.archivedAt.getTime()
    if (typeof doc.archivedAt === 'string') {
      const ms = Date.parse(doc.archivedAt)
      if (Number.isFinite(ms)) return ms
    }
    return Date.now()
  }

  private mapTeamTop(
    doc: ArchiveDoc,
    valueOf: (row: Record<string, unknown>) => number = (row) => numberValue(row.points),
  ): TeamRowResponse[] {
    const fromTop = Array.isArray(doc.teamTop) ? doc.teamTop : []
    const fromClans = Array.isArray(doc.clans) ? doc.clans : []
    const topHasValues = fromTop.some((row) => valueOf(row) > 0)
    const rows = topHasValues ? fromTop : fromClans.length ? fromClans : fromTop
    const ranked = rows
      .slice()
      .map((row) => ({ row, value: valueOf(row) }))
      .filter((entry) => entry.value > 0)
      .sort((a, b) => b.value - a.value || text(a.row.name).localeCompare(text(b.row.name)))
      .slice(0, 10)
    return ranked.map((entry, index) => {
      const row = entry.row
      const name = text(row.name) || 'Unknown'
      const tag = text(row.tag) || name
      const memberCount = intValue(row.memberCount) || (Array.isArray(row.members) ? row.members.length : 0)
      const leader = text(row.leaderName)
      const leaderUuid = text(row.leaderUuid)
      return {
        rank: index + 1,
        name,
        tag,
        members: memberCount,
        maxMembers: intValue(row.maxMembers) || 8,
        points: Math.round(entry.value),
        trend: 'flat' as const,
        ...(leader ? { leader } : {}),
        ...(leaderUuid ? { leaderUuid } : {}),
        membersPreview: Array.isArray(row.members)
          ? row.members
              .map((m) => text((m as Record<string, unknown>).name))
              .filter(Boolean)
              .slice(0, 4)
          : [],
      }
    })
  }

  private mapArchivePlayerBoards(doc: ArchiveDoc): Record<PlayerBoardMetric, StatRowResponse[]> {
    const boards = emptyPlayerBoards<StatRowResponse>()
    const players = Array.isArray(doc.players) ? doc.players : []
    if (!players.length) return boards

    const fieldPick = {
      kills: (row: Record<string, unknown>) => intValue(row.kills),
      killstreaks: (row: Record<string, unknown>) => intValue(row.bestStreak),
      assists: (row: Record<string, unknown>) => intValue(row.assists),
      targets: (row: Record<string, unknown>) => intValue(row.targetKills),
      duels: (row: Record<string, unknown>) => intValue(row.duelWins),
      bounties: (row: Record<string, unknown>) => numberValue(row.totalBountyEarned),
      claims: (row: Record<string, unknown>) => intValue(row.bountiesClaimedCount),
      wanted: (row: Record<string, unknown>) => numberValue(row.bounty),
    } as const
    for (const metric of Object.keys(PLAYER_FIELD_METRICS) as Array<keyof typeof PLAYER_FIELD_METRICS>) {
      boards[metric] = this.rankArchivePlayers(players, fieldPick[metric])
    }
    boards.kdr = this.rankArchivePlayers(players, (row) => {
      const kills = intValue(row.kills)
      if (kills < KDR_MIN_KILLS) return 0
      return computeKdr(kills, intValue(row.deaths))
    })
    for (const metric of PLAYER_STAT_METRICS) {
      boards[metric] = this.rankArchivePlayers(players, (row) => this.archiveStat(row, metric))
    }
    return boards
  }

  private rankArchivePlayers(
    players: Array<Record<string, unknown>>,
    valueOf: (row: Record<string, unknown>) => number,
  ): StatRowResponse[] {
    return players
      .map((row) => ({
        name: text(row.name) || 'Unknown',
        uuid: text(row.uuid),
        value: valueOf(row),
      }))
      .filter((row) => row.value > 0 && row.name !== 'Unknown')
      .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
      .slice(0, 10)
      .map((row, index) => ({
        rank: index + 1,
        name: row.name,
        uuid: row.uuid,
        value: row.value,
        trend: 'flat' as const,
      }))
  }

  private archiveStat(row: Record<string, unknown>, key: string): number {
    const stats = row.stats
    if (stats && typeof stats === 'object') {
      const nested = intValue((stats as Record<string, unknown>)[key])
      if (nested > 0) return nested
    }
    return intValue(row[key])
  }

  private mapStatTop(rows: Array<Record<string, unknown>> | undefined): StatRowResponse[] {
    if (!rows?.length) return []
    return rows.slice(0, 10).map((row, index) => ({
      rank: intValue(row.rank) || index + 1,
      name: text(row.name) || 'Unknown',
      uuid: text(row.uuid),
      value: intValue(row.value),
      trend: 'flat' as const,
    }))
  }

  private mapVotes(doc: ArchiveDoc): VoteRowResponse[] {
    const top = doc.votes?.top
    if (top?.length) {
      return top.slice(0, 10).map((row, index) => ({
        rank: intValue(row.rank) || index + 1,
        name: text(row.name) || 'Unknown',
        uuid: '',
        votes: intValue(row.votes),
      }))
    }
    const players = doc.votes?.players
    if (!players) return []
    return Object.entries(players)
      .map(([uuid, entry]) => ({
        rank: 0,
        name: text(entry.name) || uuid,
        uuid,
        votes: intValue(entry.count),
      }))
      .filter((row) => row.votes > 0)
      .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name))
      .slice(0, 10)
      .map((row, index) => ({ ...row, rank: index + 1 }))
  }

  private findPlayerClan(
    doc: ArchiveDoc,
    uuid: string,
    name: string,
  ): { name: string; tag: string; role: string } | null {
    if (!doc.clans?.length) return null
    for (const clan of doc.clans) {
      const members = Array.isArray(clan.members) ? clan.members : []
      for (const raw of members) {
        const m = raw as Record<string, unknown>
        if ((uuid && text(m.uuid) === uuid) || (name && text(m.name).toLowerCase() === name.toLowerCase())) {
          return {
            name: text(clan.name) || text(clan.tag),
            tag: text(clan.tag) || text(clan.name),
            role: text(m.role) === 'RECRUIT' ? 'MEMBER' : text(m.role) || 'MEMBER',
          }
        }
      }
    }
    return null
  }
}

function roleOrder(role: string): number {
  if (role === 'LEADER') return 0
  if (role === 'CAPTAIN') return 1
  if (role === 'MEMBER') return 2
  return 3
}
