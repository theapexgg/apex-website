import { createHash, randomBytes } from 'node:crypto'
import type { Collection } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { WebsiteSessionDocument } from '../types-auth.js'
import { config } from '../config.js'

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export class SessionRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private col(): Collection<WebsiteSessionDocument> {
    return this.mongo.db().collection<WebsiteSessionDocument>('website_sessions')
  }

  async ensureIndexes(): Promise<void> {
    await this.col().createIndexes([{ key: { tokenHash: 1 }, unique: true }, { key: { uuid: 1 } }, { key: { expiresAt: 1 } }])
  }

  async create(uuid: string): Promise<string> {
    const token = randomBytes(32).toString('base64url')
    const now = Date.now()
    const expiresAt = now + config.sessionTtlSeconds * 1000
    await this.col().insertOne({
      _id: randomBytes(12).toString('hex'),
      tokenHash: hashToken(token),
      uuid,
      createdAt: now,
      expiresAt,
      lastSeenAt: now,
    })
    return token
  }

  async findUuidByToken(token: string): Promise<string | null> {
    const now = Date.now()
    const doc = await this.col().findOne({ tokenHash: hashToken(token), expiresAt: { $gt: now } })
    if (!doc) return null
    await this.col().updateOne({ _id: doc._id }, { $set: { lastSeenAt: now } })
    return doc.uuid
  }

  async revokeToken(token: string): Promise<void> {
    await this.col().deleteOne({ tokenHash: hashToken(token) })
  }

  async revokeAllForUuid(uuid: string): Promise<void> {
    await this.col().deleteMany({ uuid })
  }
}
