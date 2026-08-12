import { config } from '../config.js'
import type { PlayerComparisonResponse, PlayerProfileResponse, PlayerSummaryResponse } from '../contracts.js'
import { AsyncCache } from '../core/cache.js'
import type { AccountRepository } from '../repositories/account-repository.js'
import { orderAwards, type AwardsRepository } from '../repositories/awards-repository.js'
import type { LuckPermsRepository } from '../repositories/luckperms-repository.js'
import type { NetworkCoreRepository } from '../repositories/networkcore-repository.js'
import type { PlayerRepository } from '../repositories/player-repository.js'
import type { PublicPlayerDocument } from '../types.js'

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function intValue(value: unknown): number {
  return Math.max(0, Math.trunc(numberValue(value)))
}

function iso(value: unknown): string | undefined {
  const ms = numberValue(value)
  if (ms <= 0) return undefined
  const date = new Date(ms)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function publicModeStats(stats: Record<string, unknown> | undefined): Record<string, number> {
  if (!stats) return {}
  const output: Record<string, number> = {}
  for (const [key, raw] of Object.entries(stats)) {
    const value = intValue(raw)
    if (value > 0 && key.length <= 48) output[key] = value
  }
  return output
}

function voteRank(uuid: string, votes: number, players: Record<string, { count?: number }> | undefined): number | undefined {
  if (!players || votes <= 0) return undefined
  let ahead = 0
  for (const [id, entry] of Object.entries(players)) {
    if (id === uuid) continue
    if (intValue(entry.count) > votes) ahead += 1
  }
  return ahead + 1
}

export class PlayerService {
  private readonly cache = new AsyncCache<unknown>(config.cacheMaxEntries)

  constructor(
    private readonly repository: PlayerRepository,
    private readonly awards: AwardsRepository,
    private readonly accounts: AccountRepository,
    private readonly networkcore: NetworkCoreRepository,
    private readonly luckperms: LuckPermsRepository,
  ) {}

  async search(query: string, limit: number): Promise<PlayerSummaryResponse[]> {
    const key = `search:${query.toLowerCase()}:${limit}`
    return this.cache.get(key, config.searchCacheMs, async () => {
      const docs = await this.repository.search(query, limit)
      return docs.filter((doc) => doc.name).map((doc) => ({ name: doc.name as string, uuid: doc._id }))
    }) as Promise<PlayerSummaryResponse[]>
  }

  async profile(name: string): Promise<PlayerProfileResponse | null> {
    return this.cache.get(`player:${name.toLowerCase()}`, config.playerCacheMs, async () => {
      const player = await this.repository.findByName(name)
      if (!player || !player.name) return null
      return this.buildProfile(player)
    }) as Promise<PlayerProfileResponse | null>
  }

  async compare(left: string, right: string): Promise<PlayerComparisonResponse | null> {
    const [a, b] = await Promise.all([this.profile(left), this.profile(right)])
    if (!a || !b) return null
    return { players: [a, b], generatedAt: Date.now() }
  }

  cacheSize(): number {
    return this.cache.size()
  }

  invalidatePlayerCache(): void {
    this.cache.delete('player:')
  }

  private async buildProfile(player: PublicPlayerDocument): Promise<PlayerProfileResponse> {
    const kills = intValue(player.kills)
    const deaths = intValue(player.deaths)
    const assists = intValue(player.assists)
    const streak = intValue(player.streak)
    const bestStreak = intValue(player.bestStreak)
    const targetKills = intValue(player.targetKills)
    const duelWins = intValue(player.duelWins)
    const duelLosses = intValue(player.duelLosses)
    const playerName = player.name || player._id
    const voteDocPromise = this.repository.monthlyVotes()
    const clanPromise = this.repository.findClanForPlayer(player._id, playerName)
    const awardsPromise = this.awards.forPlayer(player._id, player.awards)
    const accountPromise = this.accounts.findByUuid(player._id)
    const networkPromise = this.resolveNetwork(player._id, playerName)
    const networkRankPromise = this.luckperms.resolveRank(player._id, playerName)
    const [
      voteDoc,
      clan,
      rawAwards,
      account,
      network,
      networkRank,
    ] = await Promise.all([
      voteDocPromise,
      clanPromise,
      awardsPromise,
      accountPromise,
      networkPromise,
      networkRankPromise,
    ])
    const playtimeSeconds = Math.max(
      network.activity ? intValue(network.activity.playtimeSeconds) : 0,
      intValue(player.playtimeSeconds),
    )
    const ranksPromise = Promise.all([
      this.repository.rankBy('kills', kills),
      this.repository.rankBy('bestStreak', bestStreak),
      this.repository.rankBy('assists', assists),
      this.repository.rankBy('playtimeSeconds', playtimeSeconds),
      this.repository.rankBy('duelWins', duelWins),
    ])
    const [killsRank, streakRank, assistsRank, playtimeRank, duelRank] = await ranksPromise
    const voteEntry = voteDoc?.players?.[player._id]
    const monthlyVotes = intValue(voteEntry?.count)
    const role = clan ? this.repository.clanRoleForPlayer(clan, player._id, playerName) : undefined
    const totalDuels = duelWins + duelLosses
    // Profile Level is network-owned; merge with Apex during migration/backfill.
    const networkXp = network.activity ? intValue(network.activity.profileXp) : 0
    const apexXp = intValue(player.profileXp)
    const useNetworkProfile = Boolean(network.activity) && (
      networkXp > 0
      || intValue(network.activity?.profileLevel) > 0
      || networkXp >= apexXp
    )
    const profileXp = useNetworkProfile ? networkXp : apexXp
    const profileLevel = useNetworkProfile && intValue(network.activity?.profileLevel) > 0
      ? intValue(network.activity?.profileLevel)
      : intValue(player.profileLevel)
    const xpIntoLevel = useNetworkProfile
      ? intValue(network.activity?.profileXpIntoLevel)
      : intValue(player.profileXpIntoLevel)
    const xpForNextLevel = useNetworkProfile
      ? intValue(network.activity?.profileXpForNextLevel)
      : intValue(player.profileXpForNextLevel)
    const networkFirstJoin = network.activity?.firstJoinAt
      ? new Date(network.activity.firstJoinAt).toISOString()
      : undefined
    const firstJoin = networkFirstJoin || iso(player.firstJoinAt)
    const lastJoin = iso(player.lastJoinAt)
    const lastSeen = iso(player.lastSeenAt)
    const ranks: PlayerProfileResponse['ranks'] = {}
    if (killsRank !== undefined) ranks.kills = killsRank
    if (streakRank !== undefined) ranks.killstreaks = streakRank
    const monthlyVoteRank = voteRank(player._id, monthlyVotes, voteDoc?.players)
    if (monthlyVoteRank !== undefined) ranks.votes = monthlyVoteRank
    if (assistsRank !== undefined) ranks.assists = assistsRank
    if (playtimeRank !== undefined) ranks.playtime = playtimeRank
    if (duelRank !== undefined) ranks.duels = duelRank
    const profile: PlayerProfileResponse['profile'] = { xp: profileXp }
    if (profileLevel > 0) profile.level = profileLevel
    if (xpForNextLevel > 0) {
      profile.xpIntoLevel = xpIntoLevel
      profile.xpForNextLevel = xpForNextLevel
    }
    const ordered = orderAwards(rawAwards, account?.awardOrder, account?.featuredAwardId)
    const updatedAt = intValue(player.publicUpdatedAt)
    return {
      name: player.name || player._id,
      uuid: player._id,
      kills,
      deaths,
      assists,
      kdr: deaths === 0 ? kills : kills / deaths,
      streak,
      bestStreak,
      targetKills,
      playtimeSeconds,
      clan: (() => {
        const clanName = clan?.name?.trim()
        const clanTag = clan?.tag?.trim() || clanName
        if (!clanName || !clanTag) return null
        return { name: clanName, tag: clanTag, role: role === 'RECRUIT' ? 'MEMBER' : role || 'MEMBER' }
      })(),
      monthlyVotes,
      ranks,
      ...(firstJoin ? { firstJoin } : {}),
      ...(lastJoin ? { lastJoin } : {}),
      ...(lastSeen ? { lastSeen } : {}),
      ...(network.presence ? { presence: network.presence } : {}),
      ...(networkRank
        ? { networkRank: { id: networkRank.id, label: networkRank.label, weight: networkRank.weight } }
        : {}),
      profile,
      duels: {
        wins: duelWins,
        losses: duelLosses,
        winRate: totalDuels === 0 ? 0 : (duelWins / totalDuels) * 100,
      },
      bounties: {
        current: Math.max(0, numberValue(player.bounty)),
        totalEarned: Math.max(0, numberValue(player.totalBountyEarned)),
        claimed: intValue(player.bountiesClaimedCount),
      },
      modeStats: publicModeStats(player.stats),
      awards: ordered.featured ? [ordered.featured, ...ordered.awards] : ordered.awards,
      featuredAward: ordered.featured,
      ...(updatedAt > 0 ? { updatedAt } : {}),
    }
  }

  private async resolveNetwork(
    uuid: string,
    name: string,
  ): Promise<{
    activity: Awaited<ReturnType<NetworkCoreRepository['findActivity']>>
    presence: PlayerProfileResponse['presence'] | undefined
  }> {
    try {
      const [banned, activity] = await Promise.all([
        this.networkcore.hasActiveBan(uuid),
        this.networkcore.findActivity(uuid, name),
      ])
      if (banned) {
        return {
          activity,
          presence: {
            state: 'banned',
            ...(activity?.lastKnownServer ? { server: activity.lastKnownServer } : {}),
          },
        }
      }
      if (!activity) {
        return { activity: null, presence: undefined }
      }
      if (activity.online) {
        return {
          activity,
          presence: {
            state: 'online',
            ...(activity.lastKnownServer ? { server: activity.lastKnownServer } : {}),
          },
        }
      }
      return {
        activity,
        presence: {
          state: 'offline',
          ...(activity.lastKnownServer ? { server: activity.lastKnownServer } : {}),
          ...(activity.lastLogout ? { lastSeenAt: activity.lastLogout } : {}),
        },
      }
    } catch {
      // NetworkCore DB may be unavailable; profile still works without the badge/level.
      return { activity: null, presence: undefined }
    }
  }
}
