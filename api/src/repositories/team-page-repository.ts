import type { Collection } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { TeamPageDocument } from '../types-auth.js'

export class TeamPageRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private col(): Collection<TeamPageDocument> {
    return this.mongo.db().collection<TeamPageDocument>('team_pages')
  }

  async ensureIndexes(): Promise<void> {
    await this.col().createIndexes([{ key: { tagLower: 1 }, unique: true }])
  }

  async findByTag(tag: string): Promise<TeamPageDocument | null> {
    return this.col().findOne({ tagLower: tag.trim().toLowerCase() })
  }

  async upsert(
    tag: string,
    patch: {
      backgroundUrl?: string | null
      motd?: string | null
      featuredAwardId?: string | null
      updatedByUuid: string
    },
  ): Promise<TeamPageDocument> {
    const tagTrim = tag.trim()
    const tagLower = tagTrim.toLowerCase()
    const now = Date.now()
    const $set: Record<string, unknown> = {
      tag: tagTrim,
      tagLower,
      updatedByUuid: patch.updatedByUuid,
      updatedAt: now,
    }
    const $unset: Record<string, ''> = {}
    if (patch.backgroundUrl === null) $unset.backgroundUrl = ''
    else if (typeof patch.backgroundUrl === 'string') $set.backgroundUrl = patch.backgroundUrl
    if (patch.motd === null) $unset.motd = ''
    else if (typeof patch.motd === 'string') $set.motd = patch.motd
    if (patch.featuredAwardId === null) $unset.featuredAwardId = ''
    else if (typeof patch.featuredAwardId === 'string') $set.featuredAwardId = patch.featuredAwardId

    await this.col().updateOne(
      { tagLower },
      {
        $set,
        ...(Object.keys($unset).length ? { $unset } : {}),
        $setOnInsert: { _id: tagLower },
      },
      { upsert: true },
    )
    return (await this.findByTag(tagTrim)) as TeamPageDocument
  }
}
