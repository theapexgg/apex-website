import type { Collection } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { WebsiteAccountDocument } from '../types-auth.js'

export class AccountRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private col(): Collection<WebsiteAccountDocument> {
    return this.mongo.db().collection<WebsiteAccountDocument>('website_accounts')
  }

  async ensureIndexes(): Promise<void> {
    await this.col().createIndexes([
      { key: { ignLower: 1 }, unique: true },
      { key: { discordId: 1 }, unique: true, sparse: true },
    ])
  }

  async findByUuid(uuid: string): Promise<WebsiteAccountDocument | null> {
    return this.col().findOne({ _id: uuid })
  }

  async findByIgn(ign: string): Promise<WebsiteAccountDocument | null> {
    return this.col().findOne({ ignLower: ign.trim().toLowerCase() })
  }

  async findByDiscordId(discordId: string): Promise<WebsiteAccountDocument | null> {
    return this.col().findOne({ discordId })
  }

  async upsertAccount(doc: WebsiteAccountDocument): Promise<WebsiteAccountDocument> {
    await this.col().updateOne(
      { _id: doc._id },
      {
        $set: {
          ign: doc.ign,
          ignLower: doc.ignLower,
          ...(doc.discordId ? { discordId: doc.discordId } : {}),
          ...(doc.passwordHash ? { passwordHash: doc.passwordHash } : {}),
          ...(doc.awardOrder ? { awardOrder: doc.awardOrder } : {}),
          ...(doc.featuredAwardId !== undefined ? { featuredAwardId: doc.featuredAwardId } : {}),
          updatedAt: Date.now(),
          ...(doc.lastLoginAt ? { lastLoginAt: doc.lastLoginAt } : {}),
        },
        $setOnInsert: { createdAt: doc.createdAt },
      },
      { upsert: true },
    )
    return (await this.findByUuid(doc._id)) as WebsiteAccountDocument
  }

  async setDiscordId(uuid: string, discordId: string, ign: string): Promise<WebsiteAccountDocument> {
    const now = Date.now()
    await this.col().updateOne(
      { _id: uuid },
      {
        $set: {
          discordId,
          ign,
          ignLower: ign.toLowerCase(),
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    )
    return (await this.findByUuid(uuid)) as WebsiteAccountDocument
  }

  async setPasswordHash(uuid: string, passwordHash: string): Promise<void> {
    await this.col().updateOne({ _id: uuid }, { $set: { passwordHash, updatedAt: Date.now() } })
  }

  async touchLogin(uuid: string): Promise<void> {
    await this.col().updateOne({ _id: uuid }, { $set: { lastLoginAt: Date.now(), updatedAt: Date.now() } })
  }

  async setAwardPrefs(uuid: string, awardOrder: string[], featuredAwardId: string | null): Promise<void> {
    const update: Record<string, unknown> = {
      $set: {
        awardOrder,
        updatedAt: Date.now(),
        ...(featuredAwardId ? { featuredAwardId } : {}),
      },
    }
    if (!featuredAwardId) update.$unset = { featuredAwardId: '' }
    await this.col().updateOne({ _id: uuid }, update)
  }
}
