/**
 * Shared data shapes. These mirror the JSON contract planned for apex-api so
 * switching from mock data to live fetches is a config change, not a rewrite.
 */

export type Trend = 'up' | 'down' | 'flat'

export interface TeamRow {
  rank: number
  name: string
  tag: string
  members: number
  maxMembers: number
  points: number
  trend: Trend
  /** Leader IGN — used for the #1 spotlight skin. Optional so the API can omit it. */
  leader?: string
  /** First few member IGNs (leader first) for the head previews. Optional for the API. */
  membersPreview?: string[]
}

export interface VoteRow {
  rank: number
  name: string
  uuid?: string
  votes: number
}

export interface StatRow {
  rank: number
  name: string
  uuid?: string
  value: number
}

export interface Leaderboards {
  updatedAt: number
  teams: TeamRow[]
  votes: VoteRow[]
  kills: StatRow[]
  killstreaks: StatRow[]
}

export interface PlayerSummary {
  name: string
  uuid?: string
}

/** Accolade earned by a player or team — season wins, records, milestones. */
export interface Award {
  id: string
  label: string
  detail?: string
  tier: 'gold' | 'silver' | 'bronze'
}

export interface PlayerProfile {
  name: string
  uuid?: string
  kills: number
  deaths: number
  kdr: number
  streak: number
  bestStreak: number
  targetKills: number
  playtimeSeconds: number
  clan: { name: string; tag: string; role: string } | null
  monthlyVotes: number
  ranks: { kills?: number; killstreaks?: number; votes?: number }
  /** ISO date of first join — renders the "Player since" tag. */
  firstJoin?: string
  /** Set when the player is on the staff roster, e.g. "Owner". */
  staffRole?: string
  awards: Award[]
}

export interface TeamMember {
  name: string
  role: 'LEADER' | 'CAPTAIN' | 'MEMBER'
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
  /** ISO date the team was founded. */
  founded?: string
  awards: Award[]
}

export interface NewsPost {
  slug: string
  title: string
  tag: 'Launch' | 'Update' | 'Economy' | 'Event' | 'Info'
  date: string // ISO yyyy-mm-dd
  excerpt: string
  body: string[] // paragraphs
}

export interface StaffMember {
  name: string
  role: string
  group: 'Management' | 'Staff'
}
