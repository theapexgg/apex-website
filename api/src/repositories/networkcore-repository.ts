import type { Collection, Filter } from 'mongodb'
import { config } from '../config.js'
import type { MongoDatabase } from '../database/mongo.js'
import type { VotePartyDocument } from '../types.js'

export interface NetworkPlayerActivityDocument {
  _id: string
  name?: string
  nameLower?: string
  lastKnownServer?: string
  lastLogin?: string
  lastLogout?: string
  online?: boolean
  updatedAt?: string
  profileXp?: number
  profileLevel?: number
  profileXpIntoLevel?: number
  profileXpForNextLevel?: number
  apexCoins?: number
  firstJoinAt?: number
  joinNumber?: number
  playtimeSeconds?: number
  discordLinked?: boolean
  discordId?: string
  discordLinkedAt?: number
  nickname?: string
  chatColor?: string
  ownedTags?: string[]
  activeTag?: string
}

export interface NetworkPlayerActivity {
  uuid: string
  name?: string
  lastKnownServer?: string
  lastLogin?: string
  lastLogout?: string
  online: boolean
  profileXp: number
  profileLevel: number
  profileXpIntoLevel: number
  profileXpForNextLevel: number
  apexCoins: number
  firstJoinAt?: number
  joinNumber: number
  playtimeSeconds: number
  discordLinked: boolean
  discordId?: string
  discordLinkedAt?: number
  nickname?: string
  chatColor?: string
  ownedTags: string[]
  activeTag?: string
}

export interface NetworkProfileLeaderboardRow {
  uuid: string
  name: string
  value: number
}

function intValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0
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

  async topByProfileXp(limit: number): Promise<NetworkProfileLeaderboardRow[]> {
    const docs = await this.players()
      .find({ profileXp: { $gt: 0 } })
      .project({ _id: 1, name: 1, profileXp: 1 })
      .sort({ profileXp: -1 })
      .limit(Math.max(1, Math.min(100, limit)))
      .toArray()
    return docs.map((doc) => ({
      uuid: doc._id,
      name: doc.name || doc._id,
      value: intValue(doc.profileXp),
    }))
  }

  async topByPlaytime(limit: number): Promise<NetworkProfileLeaderboardRow[]> {
    const docs = await this.players()
      .find({ playtimeSeconds: { $gt: 0 } })
      .project({ _id: 1, name: 1, playtimeSeconds: 1 })
      .sort({ playtimeSeconds: -1 })
      .limit(Math.max(1, Math.min(100, limit)))
      .toArray()
    return docs.map((doc) => ({
      uuid: doc._id,
      name: doc.name || doc._id,
      value: intValue(doc.playtimeSeconds),
    }))
  }

  async findVoteParty(): Promise<VotePartyDocument | null> {
    return this.mongo
      .dbNamed(config.networkcoreDatabase)
      .collection<VotePartyDocument>('server_meta')
      .findOne({ _id: 'vote_party' })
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
      profileXp: intValue(doc.profileXp),
      profileLevel: intValue(doc.profileLevel),
      profileXpIntoLevel: intValue(doc.profileXpIntoLevel),
      profileXpForNextLevel: intValue(doc.profileXpForNextLevel),
      apexCoins: intValue(doc.apexCoins),
      joinNumber: intValue(doc.joinNumber),
      playtimeSeconds: intValue(doc.playtimeSeconds),
      discordLinked: Boolean(doc.discordLinked),
      ownedTags: Array.isArray(doc.ownedTags)
        ? doc.ownedTags.filter((value): value is string => typeof value === 'string' && value.length > 0)
        : [],
    }
    if (doc.name) activity.name = doc.name
    const server = doc.lastKnownServer?.trim()
    if (server) activity.lastKnownServer = server
    if (doc.lastLogin) activity.lastLogin = doc.lastLogin
    if (doc.lastLogout) activity.lastLogout = doc.lastLogout
    if (typeof doc.firstJoinAt === 'number' && doc.firstJoinAt > 0) activity.firstJoinAt = doc.firstJoinAt
    if (doc.discordId) activity.discordId = doc.discordId
    if (typeof doc.discordLinkedAt === 'number' && doc.discordLinkedAt > 0) {
      activity.discordLinkedAt = doc.discordLinkedAt
    }
    if (doc.nickname) activity.nickname = doc.nickname
    if (doc.chatColor) activity.chatColor = doc.chatColor
    if (doc.activeTag) activity.activeTag = doc.activeTag
    return activity
  }
}
