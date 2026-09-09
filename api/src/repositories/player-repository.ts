import type { Collection, Filter, Sort } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { MonthlyVotesDocument, PublicClanDocument, PublicPlayerDocument, VotePartyDocument } from '../types.js'

const playerProjection = {
  _id: 1,
  name: 1,
  kills: 1,
  deaths: 1,
  assists: 1,
  streak: 1,
  bestStreak: 1,
  targetKills: 1,
  playtimeSeconds: 1,
  profileXp: 1,
  profileLevel: 1,
  profileXpIntoLevel: 1,
  profileXpForNextLevel: 1,
  duelWins: 1,
  duelLosses: 1,
  bounty: 1,
  totalBountyEarned: 1,
  bountiesClaimedCount: 1,
  firstJoinAt: 1,
  lastJoinAt: 1,
  lastSeenAt: 1,
  publicUpdatedAt: 1,
  stats: 1,
  awards: 1,
  discordId: 1,
} as const

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Dashed + compact UUID forms ApexCore may use as map keys. */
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

function memberRole(members: Record<string, string> | undefined, keys: string[]): string | undefined {
  if (!members) return undefined
  for (const key of keys) {
    const role = members[key]
    if (typeof role === 'string' && role) return role
  }
  return undefined
}

export class PlayerRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private players(): Collection<PublicPlayerDocument> {
    return this.mongo.db().collection<PublicPlayerDocument>('players')
  }

  private clans(): Collection<PublicClanDocument> {
    return this.mongo.db().collection<PublicClanDocument>('clans')
  }

  async findByName(name: string): Promise<PublicPlayerDocument | null> {
    const lower = name.toLowerCase()
    const exact = `^${escapeRegex(name)}$`
    return this.players().findOne(
      { $or: [{ nameLower: lower } as Filter<PublicPlayerDocument>, { name: { $regex: exact, $options: 'i' } }] },
      { projection: playerProjection },
    )
  }

  async findByDiscordId(discordId: string): Promise<PublicPlayerDocument | null> {
    if (!discordId) return null
    return this.players().findOne({ discordId }, { projection: playerProjection })
  }

  async search(query: string, limit: number): Promise<PublicPlayerDocument[]> {
    const lower = query.toLowerCase()
    const prefix = `^${escapeRegex(query)}`
    const lowerPrefix = `^${escapeRegex(lower)}`
    return this.players()
      .find(
        { $or: [{ nameLower: { $regex: lowerPrefix } } as Filter<PublicPlayerDocument>, { name: { $regex: prefix, $options: 'i' } }] },
        { projection: { _id: 1, name: 1 } },
      )
      .sort({ nameLower: 1, name: 1 } as Sort)
      .limit(limit)
      .toArray()
  }

  /**
   * Resolve a player's clan. Members may be keyed by dashed UUID, compact UUID,
   * or (legacy) player name — team pages already tolerate name keys via fallback.
   */
  async findClanForPlayer(uuid: string, name?: string): Promise<PublicClanDocument | null> {
    const keys = uuidVariants(uuid)
    if (name?.trim()) {
      keys.push(name.trim(), name.trim().toLowerCase())
    }

    const or: Filter<PublicClanDocument>[] = []
    for (const key of keys) {
      or.push({ [`members.${key}`]: { $exists: true } } as Filter<PublicClanDocument>)
      or.push({ leader: key } as Filter<PublicClanDocument>)
    }

    if (or.length > 0) {
      const direct = await this.clans().findOne(
        { $or: or },
        { projection: { _id: 1, name: 1, tag: 1, members: 1, leader: 1 } },
      )
      if (direct) return direct
    }

    // Last resort: scan member keys (handles odd casing / legacy shapes).
    const needle = new Set(keys.map((k) => k.toLowerCase()))
    const clans = await this.clans()
      .find({}, { projection: { _id: 1, name: 1, tag: 1, members: 1, leader: 1 } })
      .limit(2000)
      .toArray()
    for (const clan of clans) {
      const leader = typeof clan.leader === 'string' ? clan.leader.toLowerCase() : ''
      if (leader && needle.has(leader)) return clan
      for (const key of Object.keys(clan.members || {})) {
        if (needle.has(key.toLowerCase())) return clan
      }
    }
    return null
  }

  /** Role for a player inside a clan document (uuid / name key variants). */
  clanRoleForPlayer(clan: PublicClanDocument, uuid: string, name?: string): string {
    const keys = uuidVariants(uuid)
    if (name?.trim()) keys.push(name.trim(), name.trim().toLowerCase())
    const fromMembers = memberRole(clan.members, keys)
    if (fromMembers) return fromMembers
    const leader = clan.leader?.trim()
    if (leader && keys.some((k) => k.toLowerCase() === leader.toLowerCase())) return 'LEADER'
    return 'MEMBER'
  }

  async rankBy(field: keyof PublicPlayerDocument, value: number): Promise<number | undefined> {
    if (!Number.isFinite(value) || value <= 0) return undefined
    const count = await this.players().countDocuments({ [field]: { $gt: value } } as Filter<PublicPlayerDocument>)
    return count + 1
  }

  async monthlyVotes(): Promise<MonthlyVotesDocument | null> {
    return this.mongo.db().collection<MonthlyVotesDocument>('server_meta').findOne({ _id: 'monthly_votes' })
  }

  /** Legacy per-map vote party — used if NetworkCore has no document yet. */
  async findVoteParty(): Promise<VotePartyDocument | null> {
    return this.mongo.db().collection<VotePartyDocument>('server_meta').findOne({ _id: 'vote_party' })
  }

  async namesByUuid(uuids: string[]): Promise<Map<string, string>> {
    if (uuids.length === 0) return new Map()
    const expanded = new Set<string>()
    for (const uuid of uuids) {
      for (const variant of uuidVariants(uuid)) expanded.add(variant)
    }
    const docs = await this.players()
      .find({ _id: { $in: [...expanded] } }, { projection: { _id: 1, name: 1 } })
      .toArray()
    const byId = new Map(docs.map((doc) => [doc._id, doc.name || doc._id]))
    // Also index compact ↔ dashed so callers with either form resolve.
    const out = new Map<string, string>()
    for (const uuid of uuids) {
      for (const variant of uuidVariants(uuid)) {
        const name = byId.get(variant)
        if (name) {
          out.set(uuid, name)
          break
        }
      }
    }
    return out
  }

  async topBy(field: keyof PublicPlayerDocument, limit: number): Promise<PublicPlayerDocument[]> {
    return this.players()
      .find({ [field]: { $gt: 0 } } as Filter<PublicPlayerDocument>, { projection: playerProjection })
      .sort({ [field]: -1, nameLower: 1 } as Sort)
      .limit(limit)
      .toArray()
  }

  async topByStat(statKey: string, limit: number): Promise<PublicPlayerDocument[]> {
    const path = `stats.${statKey}`
    return this.players()
      .find({ [path]: { $gt: 0 } } as Filter<PublicPlayerDocument>, { projection: playerProjection })
      .sort({ [path]: -1, nameLower: 1 } as Sort)
      .limit(limit)
      .toArray()
  }

  async topByKdr(
    limit: number,
    minKills: number,
  ): Promise<Array<{ player: PublicPlayerDocument; kdr: number }>> {
    const rows = await this.players()
      .aggregate<PublicPlayerDocument & { kdr: number }>([
        { $match: { kills: { $gte: minKills } } },
        {
          $addFields: {
            kdr: {
              $cond: [
                { $lte: [{ $ifNull: ['$deaths', 0] }, 0] },
                { $ifNull: ['$kills', 0] },
                { $divide: [{ $ifNull: ['$kills', 0] }, '$deaths'] },
              ],
            },
          },
        },
        { $sort: { kdr: -1, kills: -1, nameLower: 1 } },
        { $limit: limit },
        { $project: { ...playerProjection, kdr: 1 } },
      ])
      .toArray()
    return rows.map((row) => ({
      player: row,
      kdr: typeof row.kdr === 'number' && Number.isFinite(row.kdr) ? row.kdr : 0,
    }))
  }
}
