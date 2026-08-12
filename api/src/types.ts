export type Trend = 'up' | 'down' | 'flat'

export interface PublicPlayerDocument {
  _id: string
  name?: string
  nameLower?: string
  kills?: number
  deaths?: number
  assists?: number
  streak?: number
  bestStreak?: number
  targetKills?: number
  playtimeSeconds?: number
  profileXp?: number
  profileLevel?: number
  profileXpIntoLevel?: number
  profileXpForNextLevel?: number
  duelWins?: number
  duelLosses?: number
  bounty?: number
  totalBountyEarned?: number
  bountiesClaimedCount?: number
  firstJoinAt?: number
  lastJoinAt?: number
  lastSeenAt?: number
  publicUpdatedAt?: number
  stats?: Record<string, unknown>
  awards?: unknown
  discordId?: string
  discordLinked?: boolean
}

export interface PublicClanDocument {
  _id: string
  id?: string
  name?: string
  nameLower?: string
  tag?: string
  tagLower?: string
  members?: Record<string, string>
  leader?: string
  maxMembers?: number
  kills?: number
  deaths?: number
  points?: number
  kothWins?: number
  createdAt?: number
  publicUpdatedAt?: number
  awards?: unknown
}

export interface MonthlyVotesDocument {
  _id: string
  month?: string
  updatedAt?: number
  players?: Record<string, { name?: string; count?: number }>
}

/** NetworkCore (preferred) or ApexCore `server_meta` `_id: vote_party`. */
export interface VotePartyDocument {
  _id: string
  count?: number
  goal?: number
  popId?: number
  updatedAt?: number
  lastPopAt?: number
}
