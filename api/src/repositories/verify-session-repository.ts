import { createHash, randomBytes } from 'node:crypto'
import type { Collection } from 'mongodb'
import { config } from '../config.js'
import type { MongoDatabase } from '../database/mongo.js'
import type { WebsiteVerifySessionDocument } from '../types-auth.js'

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomCode(length = 8): string {
  const bytes = randomBytes(length)
  let out = ''
  for (let i = 0; i < length; i++) out += CODE_CHARS[bytes[i]! % CODE_CHARS.length]
  return out
}

export function hashIp(ip: string): string {
  return createHash('sha256').update(ip).digest('hex').slice(0, 32)
}

export class VerifySessionRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private col(): Collection<WebsiteVerifySessionDocument> {
    return this.mongo.db().collection<WebsiteVerifySessionDocument>('website_verify_sessions')
  }

  async ensureIndexes(): Promise<void> {
    await this.col().createIndexes([
      { key: { code: 1 }, unique: true },
      { key: { ignLower: 1, status: 1 } },
      { key: { expiresAt: 1 } },
    ])
  }

  async createPending(ign: string, ip: string): Promise<WebsiteVerifySessionDocument> {
    const now = Date.now()
    const ignLower = ign.trim().toLowerCase()
    await this.col().updateMany(
      { ignLower, status: 'pending' },
      { $set: { status: 'expired' as const } },
    )
    let code = randomCode()
    for (let i = 0; i < 8; i++) {
      const existing = await this.col().findOne({ code })
      if (!existing) break
      code = randomCode()
    }
    const doc: WebsiteVerifySessionDocument = {
      _id: randomBytes(12).toString('hex'),
      code,
      ign: ign.trim(),
      ignLower,
      status: 'pending',
      expiresAt: now + config.verifyCodeTtlSeconds * 1000,
      ipHash: hashIp(ip),
      attempts: 0,
      createdAt: now,
    }
    await this.col().insertOne(doc)
    return doc
  }

  async findById(id: string): Promise<WebsiteVerifySessionDocument | null> {
    return this.col().findOne({ _id: id })
  }

  async findPendingByCode(code: string): Promise<WebsiteVerifySessionDocument | null> {
    const normalized = code.trim().toUpperCase()
    const doc = await this.col().findOne({ code: normalized, status: 'pending' })
    if (!doc) return null
    if (doc.expiresAt <= Date.now()) {
      await this.col().updateOne({ _id: doc._id }, { $set: { status: 'expired' } })
      return null
    }
    return doc
  }

  async confirm(code: string, uuid: string, ign: string): Promise<WebsiteVerifySessionDocument | null> {
    const pending = await this.findPendingByCode(code)
    if (!pending) return null
    if (pending.ignLower !== ign.trim().toLowerCase()) {
      await this.col().updateOne({ _id: pending._id }, { $inc: { attempts: 1 } })
      return null
    }
    const now = Date.now()
    await this.col().updateOne(
      { _id: pending._id },
      {
        $set: {
          status: 'confirmed',
          uuid,
          ign: ign.trim(),
          ignLower: ign.trim().toLowerCase(),
          confirmedAt: now,
        },
      },
    )
    return this.findById(pending._id)
  }
}
