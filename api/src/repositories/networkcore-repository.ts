import type { Collection, Filter } from 'mongodb'
import { config } from '../config.js'
import type { MongoDatabase } from '../database/mongo.js'

export interface NetworkPlayerActivityDocument {
  _id: string
  name?: string
  nameLower?: string
  lastKnownServer?: string
  lastLogin?: string
  lastLogout?: string
  online?: boolean
  updatedAt?: string
}

export interface NetworkPlayerActivity {
  uuid: string
  name?: string
  lastKnownServer?: string
  lastLogin?: string
  lastLogout?: string
  online: boolean
}

interface NetworkPunishmentDocument {
  targetKey?: string
  type?: string
  active?: boolean
  expiresAt?: string | null
}

export class NetworkCoreRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private players(): Collection<NetworkPlayerActivityDocument> {
    return this.mongo.dbNamed(config.networkcoreDatabase).collection('players')
  }

  private punishments(): Collection<NetworkPunishmentDocument> {
    return this.mongo.dbNamed(config.networkcoreDatabase).collection('punishments')
  }

  async findActivityByUuid(uuid: string): Promise<NetworkPlayerActivity | null> {
    const doc = await this.players().findOne({ _id: uuid })
    return doc ? this.toActivity(doc) : null
  }

  async findActivityByName(name: string): Promise<NetworkPlayerActivity | null> {
    const doc = await this.players().findOne({ nameLower: name.toLowerCase() })
    return doc ? this.toActivity(doc) : null
  }

  async findActivity(uuid: string, name?: string): Promise<NetworkPlayerActivity | null> {
    const byUuid = await this.findActivityByUuid(uuid)
    if (byUuid) return byUuid
    if (name) return this.findActivityByName(name)
    return null
  }

  /** Active BAN or BLACKLIST, matching NetworkCore's activeFilter. */
  async hasActiveBan(uuid: string): Promise<boolean> {
    const now = new Date().toISOString()
    const filter: Filter<NetworkPunishmentDocument> = {
      targetKey: `player:${uuid}`,
      type: { $in: ['BAN', 'BLACKLIST'] },
      active: true,
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gt: now } },
      ],
    }
    const hit = await this.punishments().findOne(filter, { projection: { _id: 1 } })
    return Boolean(hit)
  }

  private toActivity(doc: NetworkPlayerActivityDocument): NetworkPlayerActivity {
    const activity: NetworkPlayerActivity = {
      uuid: doc._id,
      online: Boolean(doc.online),
    }
    if (doc.name) activity.name = doc.name
    const server = doc.lastKnownServer?.trim()
    if (server) activity.lastKnownServer = server
    if (doc.lastLogin) activity.lastLogin = doc.lastLogin
    if (doc.lastLogout) activity.lastLogout = doc.lastLogout
    return activity
  }
}
