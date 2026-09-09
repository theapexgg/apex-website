import type { Collection, Filter, Sort } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { PublicClanDocument } from '../types.js'

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const projection = {
  _id: 1,
  id: 1,
  name: 1,
  tag: 1,
  members: 1,
  leader: 1,
  maxMembers: 1,
  kills: 1,
  deaths: 1,
  points: 1,
  kothWins: 1,
  createdAt: 1,
  publicUpdatedAt: 1,
} as const

export class TeamRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private collection(): Collection<PublicClanDocument> {
    return this.mongo.db().collection<PublicClanDocument>('clans')
  }

  async findByTag(tag: string): Promise<PublicClanDocument | null> {
    const exact = `^${escapeRegex(tag)}$`
    const lower = tag.toLowerCase()
    return this.collection().findOne(
      {
        $or: [
          { tagLower: lower } as Filter<PublicClanDocument>,
          { nameLower: lower } as Filter<PublicClanDocument>,
          { tag: { $regex: exact, $options: 'i' } },
          { name: { $regex: exact, $options: 'i' } },
        ],
      },
      { projection },
    )
  }

  async top(limit: number): Promise<PublicClanDocument[]> {
    return this.topBy('points', limit)
  }

  async topBy(field: 'points' | 'kills' | 'kothWins', limit: number): Promise<PublicClanDocument[]> {
    return this.collection()
      .find({ [field]: { $gt: 0 } }, { projection })
      .sort({ [field]: -1, name: 1 } as Sort)
      .limit(limit)
      .toArray()
  }

  async rank(points: number): Promise<number> {
    return (await this.collection().countDocuments({ points: { $gt: points } })) + 1
  }
}
