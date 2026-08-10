import type { Collection } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { AwardDocument, PlayerAwardsDocument, TeamAwardsDocument } from '../types-auth.js'

export function normalizeAwards(raw: unknown): AwardDocument[] {
  if (!Array.isArray(raw)) return []
  const out: AwardDocument[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const id = typeof rec.id === 'string' ? rec.id.trim() : ''
    const label = typeof rec.label === 'string' ? rec.label.trim() : ''
    const tier = rec.tier === 'gold' || rec.tier === 'silver' || rec.tier === 'bronze' ? rec.tier : null
    if (!id || !label || !tier) continue
    const detail = typeof rec.detail === 'string' ? rec.detail.trim() : undefined
    out.push({ id, label, tier, ...(detail ? { detail } : {}) })
  }
  return out
}

/** Union by id; `preferred` overwrites colliding ids from `base`. */
export function mergeAwardLists(base: AwardDocument[], preferred: AwardDocument[]): AwardDocument[] {
  const byId = new Map<string, AwardDocument>()
  for (const award of base) byId.set(award.id, award)
  for (const award of preferred) byId.set(award.id, award)
  return [...byId.values()]
}

export type MergeAwardsOptions = {
  /** Award ids to drop before merging (e.g. live placement standings). */
  replaceIds?: string[]
}

function applyMerge(
  existing: AwardDocument[],
  incoming: AwardDocument[],
  options?: MergeAwardsOptions,
): AwardDocument[] {
  const drop = new Set(options?.replaceIds || [])
  const kept = drop.size ? existing.filter((a) => !drop.has(a.id)) : existing
  return mergeAwardLists(kept, incoming)
}

export class AwardsRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private players(): Collection<PlayerAwardsDocument> {
    return this.mongo.db().collection<PlayerAwardsDocument>('player_awards')
  }

  private teams(): Collection<TeamAwardsDocument> {
    return this.mongo.db().collection<TeamAwardsDocument>('team_awards')
  }

  async forPlayer(uuid: string, embedded?: unknown): Promise<AwardDocument[]> {
    const curated = await this.players().findOne({ _id: uuid })
    return mergeAwardLists(normalizeAwards(embedded), normalizeAwards(curated?.awards))
  }

  async forTeam(tag: string, embedded?: unknown): Promise<AwardDocument[]> {
    const curated = await this.teams().findOne({ _id: tag.trim().toLowerCase() })
    return mergeAwardLists(normalizeAwards(embedded), normalizeAwards(curated?.awards))
  }

  async mergePlayerAwards(
    uuid: string,
    awards: AwardDocument[],
    options?: MergeAwardsOptions,
  ): Promise<AwardDocument[]> {
    const id = uuid.trim()
    if (!id) return []
    const existing = await this.players().findOne({ _id: id })
    const next = applyMerge(normalizeAwards(existing?.awards), normalizeAwards(awards), options)
    await this.players().updateOne(
      { _id: id },
      { $set: { awards: next, updatedAt: Date.now() } },
      { upsert: true },
    )
    return next
  }

  async mergeTeamAwards(
    tag: string,
    awards: AwardDocument[],
    options?: MergeAwardsOptions,
  ): Promise<AwardDocument[]> {
    const id = tag.trim().toLowerCase()
    if (!id) return []
    const existing = await this.teams().findOne({ _id: id })
    const next = applyMerge(normalizeAwards(existing?.awards), normalizeAwards(awards), options)
    await this.teams().updateOne(
      { _id: id },
      { $set: { awards: next, updatedAt: Date.now() } },
      { upsert: true },
    )
    return next
  }

  /**
   * Clear specific award ids from every player/team doc (used when live
   * placement winners change — remove from players who no longer qualify).
   */
  async stripAwardIdsFromAllPlayers(ids: string[]): Promise<number> {
    if (!ids.length) return 0
    const result = await this.players().updateMany(
      { 'awards.id': { $in: ids } },
      { $pull: { awards: { id: { $in: ids } } } as never, $set: { updatedAt: Date.now() } },
    )
    return result.modifiedCount
  }

  async stripAwardIdsFromAllTeams(ids: string[]): Promise<number> {
    if (!ids.length) return 0
    const result = await this.teams().updateMany(
      { 'awards.id': { $in: ids } },
      { $pull: { awards: { id: { $in: ids } } } as never, $set: { updatedAt: Date.now() } },
    )
    return result.modifiedCount
  }
}

export function orderAwards(
  awards: AwardDocument[],
  order: string[] | undefined,
  featuredId: string | undefined,
): { awards: AwardDocument[]; featured: AwardDocument | null } {
  const byId = new Map(awards.map((a) => [a.id, a]))
  const ordered: AwardDocument[] = []
  const seen = new Set<string>()
  for (const id of order || []) {
    const award = byId.get(id)
    if (!award || seen.has(id)) continue
    ordered.push(award)
    seen.add(id)
  }
  for (const award of awards) {
    if (seen.has(award.id)) continue
    ordered.push(award)
  }
  const featured = featuredId ? byId.get(featuredId) || null : null
  const rest = featured ? ordered.filter((a) => a.id !== featured.id) : ordered
  return { awards: rest, featured }
}
