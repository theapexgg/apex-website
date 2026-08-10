import type { Collection } from 'mongodb'
import type { MongoDatabase } from '../database/mongo.js'
import type { AwardDocument, PlayerAwardsDocument, TeamAwardsDocument } from '../types-auth.js'

function normalizeAwards(raw: unknown): AwardDocument[] {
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

export class AwardsRepository {
  constructor(private readonly mongo: MongoDatabase) {}

  private players(): Collection<PlayerAwardsDocument> {
    return this.mongo.db().collection<PlayerAwardsDocument>('player_awards')
  }

  private teams(): Collection<TeamAwardsDocument> {
    return this.mongo.db().collection<TeamAwardsDocument>('team_awards')
  }

  async forPlayer(uuid: string, embedded?: unknown): Promise<AwardDocument[]> {
    const fromDoc = normalizeAwards(embedded)
    if (fromDoc.length) return fromDoc
    const curated = await this.players().findOne({ _id: uuid })
    return normalizeAwards(curated?.awards)
  }

  async forTeam(tag: string, embedded?: unknown): Promise<AwardDocument[]> {
    const fromDoc = normalizeAwards(embedded)
    if (fromDoc.length) return fromDoc
    const curated = await this.teams().findOne({ _id: tag.trim().toLowerCase() })
    return normalizeAwards(curated?.awards)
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
