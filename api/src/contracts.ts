import type { Trend } from './types.js'

export interface PlayerSummaryResponse {
  name: string
  uuid: string
}

export interface PlayerProfileResponse {
  name: string
  uuid: string
  kills: number
  deaths: number
  assists: number
  kdr: number
  streak: number
  bestStreak: number
  targetKills: number
  playtimeSeconds: number
  clan: { name: string; tag: string; role: string } | null
  monthlyVotes: number
  ranks: {
    kills?: number
    killstreaks?: number
    votes?: number
    assists?: number
    playtime?: number
    duels?: number
  }
  firstJoin?: string
  lastJoin?: string
  lastSeen?: string
  /** NetworkCore presence / punishment status for the profile badge. */
  presence?: {
    state: 'banned' | 'online' | 'offline'
    server?: string
    lastSeenAt?: string
  }
  /** LuckPerms primary/best group (same weight logic as NetworkCore). */
  networkRank?: {
    id: string
    label: string
    weight: number
  }
  profile: {
    xp: number
    level?: number
    xpIntoLevel?: number
    xpForNextLevel?: number
  }
  duels: {
    wins: number
    losses: number
    winRate: number
  }
  bounties: {
    current: number
    totalEarned: number
    claimed: number
  }
  modeStats: Record<string, number>
  awards: Array<{
    id: string
    label: string
    detail?: string
    tier: 'gold' | 'silver' | 'bronze'
  }>
  featuredAward?: {
    id: string
    label: string
    detail?: string
    tier: 'gold' | 'silver' | 'bronze'
  } | null
  updatedAt?: number
}

export interface TeamMemberResponse {
  name: string
  uuid?: string
  role: string
}

export interface TeamProfileResponse {
  name: string
  tag: string
  points: number
  kills: number
  deaths: number
  kothWins: number
  maxMembers: number
  members: TeamMemberResponse[]
  rank: number
  founded?: string
  awards: Array<{
    id: string
    label: string
    detail?: string
    tier: 'gold' | 'silver' | 'bronze'
  }>
  featuredAward?: {
    id: string
    label: string
    detail?: string
    tier: 'gold' | 'silver' | 'bronze'
  } | null
  page?: {
    backgroundUrl?: string
    motd?: string
    featuredAwardId?: string
  }
  updatedAt?: number
}

export interface TeamRowResponse {
  rank: number
  name: string
  tag: string
  members: number
  maxMembers: number
  points: number
  trend: Trend
  leader?: string
  /** Mojang UUID for the leader — preferred for skin renders. */
  leaderUuid?: string
  membersPreview: string[]
}

export interface StatRowResponse {
  rank: number
  name: string
  uuid: string
  value: number
  trend?: Trend
}

export interface VoteRowResponse {
  rank: number
  name: string
  uuid: string
  votes: number
}

export interface LeaderboardsResponse {
  updatedAt: number
  teams: TeamRowResponse[]
  teamKills: TeamRowResponse[]
  teamKoth: TeamRowResponse[]
  votes: VoteRowResponse[]
  kills: StatRowResponse[]
  killstreaks: StatRowResponse[]
  /** Every player combat / event / bounty board, including kills and killstreaks. */
  players: Record<string, StatRowResponse[]>
}

export interface VotePartyResponse {
  count: number
  goal: number
  remaining: number
  progress: number
  updatedAt: number
}

export interface MetricBoardResponse {
  metric: string
  updatedAt: number
  rows: StatRowResponse[]
}

export interface PlayerComparisonResponse {
  players: [PlayerProfileResponse, PlayerProfileResponse]
  generatedAt: number
}
