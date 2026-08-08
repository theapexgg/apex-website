import type { Collection, Document, Filter, Sort } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { MonthlyVotesDocument, PublicClanDocument, PublicPlayerDocument } from '../types.js'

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
} as const

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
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

  async findClanForPlayer(uuid: string): Promise<PublicClanDocument | null> {
    return this.clans().findOne(
      { [`members.${uuid}`]: { $exists: true } } as Filter<PublicClanDocument>,
      { projection: { _id: 1, name: 1, tag: 1, members: 1 } },
    )
  }

  async rankBy(field: keyof PublicPlayerDocument, value: number): Promise<number | undefined> {
    if (!Number.isFinite(value) || value <= 0) return undefined
    const count = await this.players().countDocuments({ [field]: { $gt: value } } as Filter<PublicPlayerDocument>)
    return count + 1
  }

  async monthlyVotes(): Promise<MonthlyVotesDocument | null> {
    return this.mongo.db().collection<MonthlyVotesDocument>('server_meta').findOne({ _id: 'monthly_votes' })
  }

  async namesByUuid(uuids: string[]): Promise<Map<string, string>> {
    if (uuids.length === 0) return new Map()
    const docs = await this.players()
      .find({ _id: { $in: uuids } }, { projection: { _id: 1, name: 1 } })
      .toArray()
    return new Map(docs.map((doc) => [doc._id, doc.name || doc._id]))
  }

  async topBy(field: keyof PublicPlayerDocument, limit: number): Promise<PublicPlayerDocument[]> {
    return this.players()
      .find({ [field]: { $gt: 0 } } as Filter<PublicPlayerDocument>, { projection: playerProjection })
      .sort({ [field]: -1, nameLower: 1 } as Sort)
      .limit(limit)
      .toArray()
  }
}
