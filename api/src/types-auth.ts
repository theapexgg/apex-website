export interface WebsiteAccountDocument {
  _id: string
  ign: string
  ignLower: string
  discordId?: string
  passwordHash?: string
  awardOrder?: string[]
  featuredAwardId?: string
  createdAt: number
  lastLoginAt?: number
  updatedAt?: number
}

export interface WebsiteVerifySessionDocument {
  _id: string
  code: string
  ign: string
  ignLower: string
  uuid?: string
  status: 'pending' | 'confirmed' | 'expired'
  expiresAt: number
  ipHash: string
  attempts: number
  createdAt: number
  confirmedAt?: number
}

export interface WebsiteSessionDocument {
  _id: string
  tokenHash: string
  uuid: string
  createdAt: number
  expiresAt: number
  lastSeenAt: number
}

export interface TeamPageDocument {
  _id: string
  tag: string
  tagLower: string
  backgroundUrl?: string
  motd?: string
  featuredAwardId?: string
  updatedByUuid?: string
  updatedAt: number
}

export interface AwardDocument {
  id: string
  label: string
  detail?: string
  tier: 'gold' | 'silver' | 'bronze'
}

export interface PlayerAwardsDocument {
  _id: string
  awards: AwardDocument[]
  updatedAt?: number
}

export interface TeamAwardsDocument {
  _id: string
  awards: AwardDocument[]
  updatedAt?: number
}
