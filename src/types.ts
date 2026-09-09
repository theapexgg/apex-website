export type Trend = 'up' | 'down' | 'flat'

export interface TeamRow {
  rank: number
  name: string
  tag: string
  members: number
  maxMembers: number
  points: number
  trend: Trend
  leader?: string
  leaderUuid?: string
  membersPreview?: string[]
}

export interface VoteRow {
  rank: number
  name: string
  uuid?: string
  votes: number
}

export interface VoteParty {
  count: number
  goal: number
  remaining: number
  progress: number
  updatedAt: number
}

export interface StatRow {
  rank: number
  name: string
  uuid?: string
  value: number
  trend?: Trend
}

export interface Leaderboards {
  updatedAt: number
  teams: TeamRow[]
  teamKills?: TeamRow[]
  teamKoth?: TeamRow[]
  votes: VoteRow[]
  kills: StatRow[]
  killstreaks: StatRow[]
  players?: Record<string, StatRow[]>
}

export interface PlayerSummary {
  name: string
  uuid?: string
}

export interface Award {
  id: string
  label: string
  detail?: string
  tier: 'gold' | 'silver' | 'bronze'
}

export interface PlayerRanks {
  kills?: number
  killstreaks?: number
  votes?: number
  assists?: number
  playtime?: number
  duels?: number
}

export interface PlayerProfile {
  name: string
  uuid?: string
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
  ranks: PlayerRanks
  firstJoin?: string
  lastJoin?: string
  lastSeen?: string
  /** NetworkCore presence / punishment status for the profile badge. */
  presence?: {
    state: 'banned' | 'online' | 'offline'
    server?: string
    lastSeenAt?: string
  }
  /** LuckPerms primary/best group (donor / staff rank). */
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
  awards: Award[]
  featuredAward?: Award | null
  updatedAt?: number
}

export interface TeamMember {
  name: string
  uuid?: string
  role: 'LEADER' | 'CAPTAIN' | 'MEMBER' | 'RECRUIT'
}

export interface TeamProfile {
  name: string
  tag: string
  points: number
  kills: number
  deaths: number
  kothWins: number
  maxMembers: number
  members: TeamMember[]
  rank?: number
  founded?: string
  awards: Award[]
  featuredAward?: Award | null
  page?: {
    backgroundUrl?: string
    motd?: string
    featuredAwardId?: string
  }
  updatedAt?: number
}

export interface NewsPost {
  slug: string
  title: string
  tag: 'Launch' | 'Update' | 'Economy' | 'Event' | 'Info'
  date: string
  excerpt: string
  body: string[]
}

export interface StaffMember {
  name: string
  /** Mojang UUID — required for skins.mcstats.com renders. */
  uuid?: string
  role: string
  group: 'Management' | 'Staff'
}
