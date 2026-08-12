import type { Collection } from 'mongodb'
import {
  computeKdr,
  HISTORICAL_PLAYER_AWARDS,
  intStat,
  KDR_50_THRESHOLD,
  KILLS_100_THRESHOLD,
  kdr50Award,
  kills100Award,
  liveReplaceableIds,
  lmsWinnerAward,
  lmsWinsFromStats,
  placementAward,
  type PlacementRank,
  PLACEMENT_RANKS,
} from '../awards/catalog.js'
import type { MongoDatabase } from '../database/mongo.js'
import type { AwardsRepository } from '../repositories/awards-repository.js'
import type { TeamRepository } from '../repositories/team-repository.js'
import type { AwardDocument } from '../types-auth.js'
import type { PublicClanDocument, PublicPlayerDocument } from '../types.js'
import type { SeasonService } from './season-service.js'

type ArchiveDoc = {
  _id?: string
  seasonNumber?: number
  clans?: Array<Record<string, unknown>>
  teamTop?: Array<Record<string, unknown>>
  players?: Array<Record<string, unknown>>
}

export type AwardsSyncResult = {
  season: number
  archivedSeasons: number[]
  playersTouched: number
  teamsTouched: number
  grants: {
    kills100: number
    kdr50: number
    placements: number
    lms: number
  }
  durationMs: number
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** Expand dashed/compact UUID forms so clan member keys resolve to player docs. */
function uuidVariants(uuid: string): string[] {
  const raw = uuid.trim()
  if (!raw) return []
  const compact = raw.replace(/-/g, '').toLowerCase()
  const out = new Set<string>([raw, raw.toLowerCase(), compact])
  if (compact.length === 32) {
    out.add(
      `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}-${compact.slice(16, 20)}-${compact.slice(20)}`,
    )
  }
  return [...out]
}

type PlayerGrantBucket = Map<string, AwardDocument[]>
type TeamGrantBucket = Map<string, AwardDocument[]>

function pushAward(bucket: PlayerGrantBucket | TeamGrantBucket, key: string, award: AwardDocument): void {
  const id = key.trim()
  if (!id) return
  const list = bucket.get(id) || []
  // Dedupe by award id within the bucket list.
  if (!list.some((a) => a.id === award.id)) list.push(award)
  bucket.set(id, list)
}

export class AwardsGrantService {
  private syncing = false

  constructor(
    private readonly mongo: MongoDatabase,
    private readonly seasons: SeasonService,
    private readonly awards: AwardsRepository,
    private readonly teams: TeamRepository,
  ) {}

  private archives(): Collection<ArchiveDoc> {
    return this.mongo.db().collection<ArchiveDoc>('season_archives')
  }

  private playersCol(): Collection<PublicPlayerDocument> {
    return this.mongo.db().collection<PublicPlayerDocument>('players')
  }

  /** Resolve a clan member key (uuid / name) to the canonical players._id when possible. */
  private async resolvePlayerId(key: string): Promise<string | null> {
    const trimmed = key.trim()
    if (!trimmed) return null
    const variants = uuidVariants(trimmed)
    if (variants.length) {
      const byId = await this.playersCol().findOne(
        { _id: { $in: variants } },
        { projection: { _id: 1 } },
      )
      if (byId?._id) return byId._id
    }
    const lower = trimmed.toLowerCase()
    const byName = await this.playersCol().findOne(
      { $or: [{ nameLower: lower }, { name: trimmed }] } as never,
      { projection: { _id: 1 } },
    )
    return byName?._id || null
  }

  async sync(): Promise<AwardsSyncResult> {
    if (this.syncing) {
      return {
        season: 0,
        archivedSeasons: [],
        playersTouched: 0,
        teamsTouched: 0,
        grants: { kills100: 0, kdr50: 0, placements: 0, lms: 0 },
        durationMs: 0,
      }
    }
    this.syncing = true
    const started = Date.now()
    try {
      const { current, archived } = await this.seasons.list()
      const playerGrants: PlayerGrantBucket = new Map()
      const teamGrants: TeamGrantBucket = new Map()
      const counts = { kills100: 0, kdr50: 0, placements: 0, lms: 0 }

      await this.grantLiveSeason(current, playerGrants, teamGrants, counts)

      for (const season of archived) {
        if (season === current) continue
        await this.grantArchivedSeason(season, playerGrants, teamGrants, counts)
      }

      await this.grantHistorical(playerGrants, counts)

      // Live placement + LMS: strip old holders, then write new winners.
      const replaceIds = liveReplaceableIds(current)
      await this.awards.stripAwardIdsFromAllPlayers(replaceIds)
      await this.awards.stripAwardIdsFromAllTeams(replaceIds)

      let playersTouched = 0
      for (const [uuid, list] of playerGrants) {
        const hasLiveReplaceable = list.some((a) => replaceIds.includes(a.id))
        if (hasLiveReplaceable) {
          await this.awards.mergePlayerAwards(uuid, list, { replaceIds })
        } else {
          await this.awards.mergePlayerAwards(uuid, list)
        }
        playersTouched += 1
      }

      let teamsTouched = 0
      for (const [tag, list] of teamGrants) {
        const hasLiveReplaceable = list.some((a) => replaceIds.includes(a.id))
        if (hasLiveReplaceable) {
          await this.awards.mergeTeamAwards(tag, list, { replaceIds })
        } else {
          await this.awards.mergeTeamAwards(tag, list)
        }
        teamsTouched += 1
      }

      return {
        season: current,
        archivedSeasons: archived,
        playersTouched,
        teamsTouched,
        grants: counts,
        durationMs: Date.now() - started,
      }
    } finally {
      this.syncing = false
    }
  }

  private async grantLiveSeason(
    season: number,
    playerGrants: PlayerGrantBucket,
    teamGrants: TeamGrantBucket,
    counts: AwardsSyncResult['grants'],
  ): Promise<void> {
    const cursor = this.playersCol().find(
      {},
      { projection: { _id: 1, name: 1, kills: 1, deaths: 1, stats: 1 } },
    )

    let bestLms = 0
    const lmsCandidates: Array<{ uuid: string; wins: number }> = []

    for await (const player of cursor) {
      const uuid = text(player._id)
      if (!uuid) continue
      const kills = intStat(player.kills)
      const deaths = intStat(player.deaths)
      const kdr = computeKdr(kills, deaths)

      if (kills >= KILLS_100_THRESHOLD) {
        pushAward(playerGrants, uuid, kills100Award(season, kills))
        counts.kills100 += 1
      }
      if (kdr >= KDR_50_THRESHOLD) {
        pushAward(playerGrants, uuid, kdr50Award(season, kdr))
        counts.kdr50 += 1
      }

      const wins = lmsWinsFromStats(player.stats as Record<string, unknown> | undefined)
      if (wins > 0) {
        if (wins > bestLms) {
          bestLms = wins
          lmsCandidates.length = 0
          lmsCandidates.push({ uuid, wins })
        } else if (wins === bestLms) {
          lmsCandidates.push({ uuid, wins })
        }
      }
    }

    // Sole max LMS winner only (ties → no grant).
    if (bestLms > 0 && lmsCandidates.length === 1) {
      const { uuid, wins } = lmsCandidates[0]!
      pushAward(playerGrants, uuid, lmsWinnerAward(season, wins))
      counts.lms += 1
    }

    const topClans = await this.teams.top(3)
    for (let i = 0; i < topClans.length && i < 3; i++) {
      const rank = (i + 1) as PlacementRank
      if (!PLACEMENT_RANKS.includes(rank)) continue
      const clan = topClans[i]!
      await this.grantClanPlacement(season, rank, clan, playerGrants, teamGrants, counts)
    }
  }

  private async grantClanPlacement(
    season: number,
    rank: PlacementRank,
    clan: PublicClanDocument,
    playerGrants: PlayerGrantBucket,
    teamGrants: TeamGrantBucket,
    counts: AwardsSyncResult['grants'],
  ): Promise<void> {
    const tag = (clan.tag?.trim() || clan.name?.trim() || '').trim()
    if (!tag) return
    const award = placementAward(season, rank, tag)
    pushAward(teamGrants, tag, award)
    counts.placements += 1

    const memberUuids = Object.keys(clan.members || {})
    for (const key of memberUuids) {
      const uuid = (await this.resolvePlayerId(key)) || key
      pushAward(playerGrants, uuid, award)
      counts.placements += 1
    }
  }

  private async grantArchivedSeason(
    season: number,
    playerGrants: PlayerGrantBucket,
    teamGrants: TeamGrantBucket,
    counts: AwardsSyncResult['grants'],
  ): Promise<void> {
    const doc = await this.archives().findOne({
      $or: [{ _id: `season-${season}` }, { seasonNumber: season }],
    })
    if (!doc) return

    const archivePlayers = Array.isArray(doc.players) ? doc.players : []
    for (const entry of archivePlayers) {
      const uuid = text(entry.uuid)
      if (!uuid) continue
      const kills = intStat(entry.kills)
      const deaths = intStat(entry.deaths)
      const kdr = computeKdr(kills, deaths)
      if (kills >= KILLS_100_THRESHOLD) {
        pushAward(playerGrants, uuid, kills100Award(season, kills))
        counts.kills100 += 1
      }
      if (kdr >= KDR_50_THRESHOLD) {
        pushAward(playerGrants, uuid, kdr50Award(season, kdr))
        counts.kdr50 += 1
      }
    }

    await this.grantArchivedLms(season, archivePlayers, playerGrants, counts)

    const ranked = this.rankedArchiveClans(doc).slice(0, 3)
    for (let i = 0; i < ranked.length; i++) {
      const rank = (i + 1) as PlacementRank
      const row = ranked[i]!
      const tag = text(row.tag) || text(row.name)
      if (!tag) continue
      const award = placementAward(season, rank, tag)
      pushAward(teamGrants, tag, award)
      counts.placements += 1

      const members = this.archiveMembers(doc, tag)
      for (const member of members) {
        const raw = text(member.uuid) || text(member.name)
        if (!raw) continue
        const uuid = (await this.resolvePlayerId(raw)) || raw
        pushAward(playerGrants, uuid, award)
        counts.placements += 1
      }
    }
  }

  private rankedArchiveClans(doc: ArchiveDoc): Array<Record<string, unknown>> {
    const rows = Array.isArray(doc.teamTop) && doc.teamTop.length > 0 ? doc.teamTop : doc.clans || []
    return rows.slice().sort((a, b) => numberValue(b.points) - numberValue(a.points))
  }

  private archiveMembers(
    doc: ArchiveDoc,
    tag: string,
  ): Array<Record<string, unknown>> {
    const needle = tag.toLowerCase()
    const clans = Array.isArray(doc.clans) ? doc.clans : []
    const clan = clans.find((entry) => {
      const name = text(entry.name).toLowerCase()
      const clanTag = text(entry.tag).toLowerCase()
      return name === needle || clanTag === needle
    })
    if (!clan) {
      // Fall back to members embedded on teamTop row.
      const top = this.rankedArchiveClans(doc).find((row) => {
        const name = text(row.name).toLowerCase()
        const clanTag = text(row.tag).toLowerCase()
        return name === needle || clanTag === needle
      })
      return Array.isArray(top?.members) ? (top.members as Array<Record<string, unknown>>) : []
    }
    return Array.isArray(clan.members) ? (clan.members as Array<Record<string, unknown>>) : []
  }

  private async grantHistorical(
    playerGrants: PlayerGrantBucket,
    counts: AwardsSyncResult['grants'],
  ): Promise<void> {
    for (const entry of HISTORICAL_PLAYER_AWARDS) {
      const uuid = await this.resolvePlayerId(entry.ign)
      if (!uuid) continue
      pushAward(playerGrants, uuid, entry.award)
      if (entry.award.id.endsWith('-lms-winner')) counts.lms += 1
    }
  }

  private grantArchivedLms(
    season: number,
    archivePlayers: Array<Record<string, unknown>>,
    playerGrants: PlayerGrantBucket,
    counts: AwardsSyncResult['grants'],
  ): void {
    let bestLms = 0
    const lmsCandidates: Array<{ uuid: string; wins: number }> = []
    for (const entry of archivePlayers) {
      const uuid = text(entry.uuid)
      if (!uuid) continue
      const stats =
        entry.stats && typeof entry.stats === 'object'
          ? (entry.stats as Record<string, unknown>)
          : undefined
      const wins = lmsWinsFromStats(stats) || intStat(entry.lms_wins)
      if (wins <= 0) continue
      if (wins > bestLms) {
        bestLms = wins
        lmsCandidates.length = 0
        lmsCandidates.push({ uuid, wins })
      } else if (wins === bestLms) {
        lmsCandidates.push({ uuid, wins })
      }
    }
    if (bestLms > 0 && lmsCandidates.length === 1) {
      const { uuid, wins } = lmsCandidates[0]!
      pushAward(playerGrants, uuid, lmsWinnerAward(season, wins))
      counts.lms += 1
    }
  }
}
