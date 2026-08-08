/**
 * Mock player pool. Replace via apex-api once live (see src/config.ts API_BASE).
 * Shapes intentionally mirror the ApexCore `players` collection projection.
 */

import type { Award } from '../types'

export interface MockPlayer {
  name: string
  kills: number
  deaths: number
  streak: number
  bestStreak: number
  targetKills: number
  playtimeSeconds: number
  monthlyVotes: number
  team: string | null // team tag
  role: 'LEADER' | 'CAPTAIN' | 'MEMBER' | 'RECRUIT'
  firstJoin: string // ISO yyyy-mm-dd
}

export const PLAYERS: MockPlayer[] = [
  { name: 'ashez',     kills: 842, deaths: 210, streak: 3,  bestStreak: 35, targetKills: 12, playtimeSeconds: 403200, monthlyVotes: 142, team: 'NOVA',   role: 'LEADER',  firstJoin: '2025-04-12' },
  { name: 'Kobrazz',   kills: 791, deaths: 260, streak: 0,  bestStreak: 19, targetKills: 9,  playtimeSeconds: 361800, monthlyVotes: 128, team: 'NOVA',   role: 'CAPTAIN', firstJoin: '2025-04-12' },
  { name: 'xVendetta', kills: 764, deaths: 198, streak: 7,  bestStreak: 41, targetKills: 15, playtimeSeconds: 352100, monthlyVotes: 119, team: 'RELIC',  role: 'LEADER',  firstJoin: '2025-04-13' },
  { name: 'Draqo',     kills: 701, deaths: 305, streak: 1,  bestStreak: 29, targetKills: 6,  playtimeSeconds: 298600, monthlyVotes: 104, team: 'RELIC',  role: 'MEMBER',  firstJoin: '2025-06-02' },
  { name: 'Solvent',   kills: 688, deaths: 240, streak: 0,  bestStreak: 22, targetKills: 8,  playtimeSeconds: 276300, monthlyVotes: 97,  team: 'ZENITH', role: 'LEADER',  firstJoin: '2025-04-12' },
  { name: 'Nytrix',    kills: 653, deaths: 275, streak: 4,  bestStreak: 33, targetKills: 11, playtimeSeconds: 261400, monthlyVotes: 88,  team: 'ZENITH', role: 'CAPTAIN', firstJoin: '2025-07-19' },
  { name: 'Halvard',   kills: 617, deaths: 152, streak: 12, bestStreak: 47, targetKills: 18, playtimeSeconds: 243700, monthlyVotes: 81,  team: 'OMEN',   role: 'LEADER',  firstJoin: '2025-04-14' },
  { name: 'ZeroTrust', kills: 594, deaths: 289, streak: 0,  bestStreak: 24, targetKills: 5,  playtimeSeconds: 228900, monthlyVotes: 76,  team: 'OMEN',   role: 'MEMBER',  firstJoin: '2025-09-08' },
  { name: 'Faust',     kills: 571, deaths: 201, streak: 2,  bestStreak: 38, targetKills: 10, playtimeSeconds: 217500, monthlyVotes: 69,  team: 'FERAL',  role: 'LEADER',  firstJoin: '2025-05-27' },
  { name: 'Ridge',     kills: 548, deaths: 264, streak: 0,  bestStreak: 27, targetKills: 7,  playtimeSeconds: 205800, monthlyVotes: 61,  team: 'FERAL',  role: 'CAPTAIN', firstJoin: '2025-08-15' },
  { name: 'Vexile',    kills: 512, deaths: 231, streak: 5,  bestStreak: 21, targetKills: 4,  playtimeSeconds: 190040, monthlyVotes: 58,  team: 'NOVA',   role: 'MEMBER',  firstJoin: '2025-10-03' },
  { name: 'Cryptum',   kills: 486, deaths: 218, streak: 0,  bestStreak: 18, targetKills: 6,  playtimeSeconds: 182600, monthlyVotes: 54,  team: 'RELIC',  role: 'MEMBER',  firstJoin: '2025-11-21' },
  { name: 'Skarn',     kills: 455, deaths: 244, streak: 1,  bestStreak: 16, targetKills: 3,  playtimeSeconds: 174200, monthlyVotes: 49,  team: 'ZENITH', role: 'MEMBER',  firstJoin: '2026-01-09' },
  { name: 'Morrow',    kills: 431, deaths: 190, streak: 0,  bestStreak: 20, targetKills: 5,  playtimeSeconds: 166900, monthlyVotes: 44,  team: 'OMEN',   role: 'CAPTAIN', firstJoin: '2025-04-30' },
  { name: 'Ember',     kills: 408, deaths: 226, streak: 2,  bestStreak: 15, targetKills: 2,  playtimeSeconds: 152300, monthlyVotes: 40,  team: 'FERAL',  role: 'MEMBER',  firstJoin: '2025-12-14' },
  { name: 'Quarrel',   kills: 382, deaths: 205, streak: 0,  bestStreak: 14, targetKills: 4,  playtimeSeconds: 141800, monthlyVotes: 35,  team: null,     role: 'MEMBER',  firstJoin: '2026-02-18' },
  { name: 'Wraithe',   kills: 356, deaths: 189, streak: 0,  bestStreak: 17, targetKills: 3,  playtimeSeconds: 133500, monthlyVotes: 31,  team: null,     role: 'MEMBER',  firstJoin: '2025-06-11' },
  { name: 'Dusker',    kills: 320, deaths: 240, streak: 1,  bestStreak: 12, targetKills: 1,  playtimeSeconds: 120700, monthlyVotes: 26,  team: null,     role: 'MEMBER',  firstJoin: '2026-03-05' },
]

/**
 * Player accolades keyed by IGN. In production these come from apex-api
 * (`awards` array on the player document). Players missing here simply have
 * an empty trophy case.
 */
export const PLAYER_AWARDS: Record<string, Award[]> = {
  ashez: [
    { id: 's2-champion', label: 'Season 2 Champion', detail: 'Won the map with NOVA', tier: 'gold' },
    { id: 's2-kills', label: 'S2 Most Kills', detail: '1,104 kills across the map', tier: 'gold' },
    { id: 's1-runnerup', label: 'Season 1 Runner-Up', detail: 'Team Top #2 with NOVA', tier: 'silver' },
  ],
  Kobrazz: [
    { id: 's2-champion', label: 'Season 2 Champion', detail: 'Won the map with NOVA', tier: 'gold' },
    { id: 's2-koth', label: 'S2 KoTH Specialist', detail: 'Most KoTH captures on the map', tier: 'bronze' },
  ],
  xVendetta: [
    { id: 's1-champion', label: 'Season 1 Champion', detail: 'Won the map with RELIC', tier: 'gold' },
    { id: 's2-streak', label: 'S2 Best Killstreak', detail: '52 kills without dying', tier: 'silver' },
  ],
  Halvard: [
    { id: 's2-streak', label: 'S2 Killstreak Record', detail: '61 kills without dying', tier: 'gold' },
    { id: 's1-kills', label: 'S1 Most Kills', detail: '987 kills across the map', tier: 'silver' },
  ],
  Solvent: [
    { id: 's1-third', label: 'Season 1 Third Place', detail: 'Team Top #3 with ZENITH', tier: 'bronze' },
  ],
  Nytrix: [
    { id: 's2-votes', label: 'S2 Top Voter', detail: 'Most votes over the map', tier: 'bronze' },
  ],
  Faust: [
    { id: 's2-sprint', label: 'S2 Sprint Winner', detail: 'Won two weekly sprints with FERAL', tier: 'silver' },
  ],
}
