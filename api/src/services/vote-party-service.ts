import { config } from '../config.js'
import type { VotePartyResponse } from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import type { NetworkCoreRepository } from '../repositories/networkcore-repository.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { VotePartyDocument } from '../types.js'

function intValue(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : fallback
}

function toStatus(doc: VotePartyDocument, goalFallback: number): VotePartyResponse {
  const goal = Math.max(1, intValue(doc.goal, goalFallback) || goalFallback)
  const count = Math.min(goal, intValue(doc.count))
  return {
    count,
    goal,
    remaining: Math.max(0, goal - count),
    progress: count / goal,
    updatedAt: intValue(doc.updatedAt, Date.now()) || Date.now(),
  }
}

export class VotePartyService {
  private readonly cache = new AsyncCache<VotePartyResponse>(8)

  constructor(
    private readonly networkcore: NetworkCoreRepository,
    private readonly players: PlayerRepository,
  ) {}

  async status(): Promise<VotePartyResponse> {
    return this.cache.get('vote-party', config.votePartyCacheMs, async () => {
      try {
        const network = await this.networkcore.findVoteParty()
        if (network) return toStatus(network, config.votePartyGoal)
      } catch {
        // NetworkCore DB may be down; fall through to ApexCore.
      }
      try {
        const legacy = await this.players.findVoteParty()
        if (legacy) return toStatus(legacy, config.votePartyGoal)
      } catch {
        // ApexCore meta missing is fine — empty meter.
      }
      return {
        count: 0,
        goal: config.votePartyGoal,
        remaining: config.votePartyGoal,
        progress: 0,
        updatedAt: Date.now(),
      }
    })
  }
}
