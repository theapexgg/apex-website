import { Binary, UUID, type Collection, type Filter } from 'mongodb'
import { config } from '../config.js'
import type { MongoDatabase } from '../database/mongo.js'

export interface NetworkRank {
  id: string
  label: string
  weight: number
  prefix?: string
}

interface LuckPermsNode {
  key?: string
  permission?: string
  value?: boolean
  expiry?: number
}

interface LuckPermsUserDocument {
  _id?: unknown
  name?: string
  primaryGroup?: string
  permissions?: LuckPermsNode[]
}

interface LuckPermsGroupDocument {
  _id: string
  permissions?: LuckPermsNode[]
}

interface GroupMeta {
  id: string
  weight: number
  prefix: string
  parents: string[]
}

const DEFAULT_GROUP = 'default'

/** Known store / donor ranks — labels match ApexCore kit copy. */
const KNOWN_LABELS: Record<string, string> = {
  apex: 'APEX',
  serpent: 'Serpent',
  vanguard: 'Vanguard',
  warrior: 'Warrior',
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function nodeKey(node: LuckPermsNode): string {
  return (node.key || node.permission || '').trim()
}

function nodeActive(node: LuckPermsNode, nowSec: number): boolean {
  if (node.value === false) return false
  if (typeof node.expiry === 'number' && Number.isFinite(node.expiry) && node.expiry > 0) {
    return node.expiry > nowSec
  }
  return true
}

/** Strip legacy §/& codes and simple MiniMessage tags from LP prefixes. */
function stripFormatting(raw: string): string {
  return raw
    .replace(/[§&][0-9a-fk-orx]/gi, '')
    .replace(/<\/?[a-z0-9_#:.-]+>/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function prettifyGroupId(id: string): string {
  const known = KNOWN_LABELS[id.toLowerCase()]
  if (known) return known
  if (!id) return 'Default'
  return id
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

function labelFor(id: string, prefix: string): string {
  const known = KNOWN_LABELS[id.toLowerCase()]
  if (known) return known
  const fromPrefix = stripFormatting(prefix)
  if (fromPrefix) return fromPrefix
  return prettifyGroupId(id)
}

/**
 * LuckPerms Mongo uses UuidRepresentation.JAVA_LEGACY (Binary subtype 3).
 * Convert a dashed/compact UUID string into that Binary form for `_id` lookups.
 */
function javaLegacyUuidBinary(uuid: string): Binary | null {
  const hex = uuid.replace(/-/g, '').toLowerCase()
  if (!/^[0-9a-f]{32}$/.test(hex)) return null
  const bytes = Buffer.from(hex, 'hex')
  const msb = Buffer.alloc(8)
  const lsb = Buffer.alloc(8)
  bytes.copy(msb, 0, 0, 8)
  bytes.copy(lsb, 0, 8, 16)
  msb.swap64()
  lsb.swap64()
  return new Binary(Buffer.concat([msb, lsb]), Binary.SUBTYPE_UUID_OLD)
}

function uuidLookupValues(uuid: string): unknown[] {
  const raw = uuid.trim()
  if (!raw) return []
  const compact = raw.replace(/-/g, '').toLowerCase()
  const dashed =
    compact.length === 32
      ? `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}-${compact.slice(16, 20)}-${compact.slice(20)}`
      : raw
  const out: unknown[] = [raw, dashed, dashed.toLowerCase(), compact]
  const legacy = javaLegacyUuidBinary(dashed)
  if (legacy) out.push(legacy)
  try {
    // Standard BSON UUID (subtype 4) — some LP installs use this.
    out.push(new UUID(dashed))
  } catch {
    // ignore invalid uuid strings
  }
  return [...new Set(out)]
}

function parseGroupMeta(doc: LuckPermsGroupDocument, nowSec: number): GroupMeta {
  const id = String(doc._id || '').trim() || DEFAULT_GROUP
  let weight = 0
  let prefix = ''
  let prefixPriority = Number.NEGATIVE_INFINITY

  for (const node of doc.permissions || []) {
    if (!nodeActive(node, nowSec)) continue
    const key = nodeKey(node)
    if (!key) continue

    const weightMatch = /^weight\.(-?\d+)$/i.exec(key)
    if (weightMatch) {
      weight = Math.max(weight, Number.parseInt(weightMatch[1] || '0', 10) || 0)
      continue
    }

    const prefixMatch = /^prefix\.(-?\d+)\.(.+)$/i.exec(key)
    if (prefixMatch) {
      const priority = Number.parseInt(prefixMatch[1] || '0', 10) || 0
      if (priority >= prefixPriority) {
        prefixPriority = priority
        prefix = prefixMatch[2] || ''
      }
    }
  }

  return { id, weight, prefix, parents: parentGroups(doc.permissions, nowSec) }
}

function parentGroups(permissions: LuckPermsNode[] | undefined, nowSec: number): string[] {
  const groups: string[] = []
  for (const node of permissions || []) {
    if (!nodeActive(node, nowSec)) continue
    const key = nodeKey(node)
    const match = /^group\.(.+)$/i.exec(key)
    if (!match?.[1]) continue
    groups.push(match[1].trim())
  }
  return groups
}

export class LuckPermsRepository {
  private groupCache: { at: number; byId: Map<string, GroupMeta> } | null = null

  constructor(private readonly mongo: MongoDatabase) {}

  private db() {
    return this.mongo.dbNamed(config.luckpermsDatabase)
  }

  private users(): Collection<LuckPermsUserDocument> {
    return this.db().collection(`${config.luckpermsCollectionPrefix}users`)
  }

  private groups(): Collection<LuckPermsGroupDocument> {
    return this.db().collection(`${config.luckpermsCollectionPrefix}groups`)
  }

  /** Highest-weight inherited group — same idea as NetworkCore DisguiseRankProvider.bestGroup. */
  async resolveRank(uuid: string, name?: string): Promise<NetworkRank | null> {
    try {
      const user = await this.findUser(uuid, name)
      if (!user) return null

      const nowSec = Math.floor(Date.now() / 1000)
      const metas = await this.loadGroupMetas(nowSec)
      const inherited = this.collectInheritedGroups(user, metas, nowSec)

      let bestId =
        user.primaryGroup && user.primaryGroup.trim() ? user.primaryGroup.trim() : DEFAULT_GROUP
      let bestWeight = metas.get(bestId.toLowerCase())?.weight ?? 0

      for (const groupId of inherited) {
        const meta = metas.get(groupId.toLowerCase())
        const weight = meta?.weight ?? 0
        if (weight > bestWeight) {
          bestId = meta?.id || groupId
          bestWeight = weight
        }
      }

      const normalized = bestId.trim() || DEFAULT_GROUP
      if (normalized.toLowerCase() === DEFAULT_GROUP) return null

      const meta = metas.get(normalized.toLowerCase())
      const prefix = meta?.prefix || ''
      const rank: NetworkRank = {
        id: (meta?.id || normalized).toLowerCase(),
        label: labelFor(meta?.id || normalized, prefix),
        weight: meta?.weight ?? bestWeight,
      }
      if (prefix) rank.prefix = prefix
      return rank
    } catch {
      // LuckPerms DB may be unavailable; profile still works without the rank chip.
      return null
    }
  }

  private async findUser(uuid: string, name?: string): Promise<LuckPermsUserDocument | null> {
    const filters: Filter<LuckPermsUserDocument>[] = []
    const ids = uuidLookupValues(uuid)
    if (ids.length) filters.push({ _id: { $in: ids } } as Filter<LuckPermsUserDocument>)
    if (name?.trim()) {
      filters.push({ name: { $regex: `^${escapeRegex(name.trim())}$`, $options: 'i' } })
    }
    if (!filters.length) return null
    return this.users().findOne(filters.length === 1 ? filters[0]! : { $or: filters })
  }

  private async loadGroupMetas(nowSec: number): Promise<Map<string, GroupMeta>> {
    const ttl = config.luckpermsGroupCacheMs
    if (this.groupCache && Date.now() - this.groupCache.at < ttl) {
      return this.groupCache.byId
    }

    const byId = new Map<string, GroupMeta>()
    byId.set(DEFAULT_GROUP, { id: DEFAULT_GROUP, weight: 0, prefix: '', parents: [] })

    const docs = await this.groups().find({}).toArray()
    for (const doc of docs) {
      const meta = parseGroupMeta(doc, nowSec)
      byId.set(meta.id.toLowerCase(), meta)
    }

    this.groupCache = { at: Date.now(), byId }
    return byId
  }

  private collectInheritedGroups(
    user: LuckPermsUserDocument,
    metas: Map<string, GroupMeta>,
    nowSec: number,
  ): string[] {
    const seen = new Set<string>()
    const queue: string[] = []

    if (user.primaryGroup?.trim()) queue.push(user.primaryGroup.trim())
    for (const group of parentGroups(user.permissions, nowSec)) queue.push(group)

    while (queue.length) {
      const raw = queue.shift()
      if (!raw) continue
      const key = raw.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      const meta = metas.get(key)
      for (const parent of meta?.parents || []) {
        if (!seen.has(parent.toLowerCase())) queue.push(parent)
      }
    }

    return [...seen]
  }
}
