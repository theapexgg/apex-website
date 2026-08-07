import type { Award, Trend } from '../types'

export interface MockTeam {
  name: string
  tag: string
  points: number
  kills: number
  deaths: number
  kothWins: number
  maxMembers: number
  trend: Trend
  founded?: string // ISO yyyy-mm-dd
}

export const TEAMS: MockTeam[] = [
  { name: 'NOVA',    tag: 'NOVA',   points: 12480, kills: 1204, deaths: 806, kothWins: 6, maxMembers: 8, trend: 'up',   founded: '2025-04-12' },
  { name: 'RELIC',   tag: 'RELIC',  points: 11920, kills: 1145, deaths: 852, kothWins: 5, maxMembers: 8, trend: 'up',   founded: '2025-04-13' },
  { name: 'ZENITH',  tag: 'ZENITH', points: 10655, kills: 1032, deaths: 901, kothWins: 4, maxMembers: 8, trend: 'down', founded: '2025-05-01' },
  { name: 'OMEN',    tag: 'OMEN',   points: 9310,  kills: 958,  deaths: 887, kothWins: 3, maxMembers: 8, trend: 'flat' },
  { name: 'FERAL',   tag: 'FERAL',  points: 8775,  kills: 872,  deaths: 934, kothWins: 3, maxMembers: 8, trend: 'up' },
  { name: 'IRONVEIL', tag: 'IRON',  points: 7440,  kills: 780,  deaths: 918, kothWins: 2, maxMembers: 8, trend: 'down' },
  { name: 'HOLLOW',  tag: 'HLLW',   points: 6820,  kills: 701,  deaths: 940, kothWins: 1, maxMembers: 8, trend: 'flat' },
  { name: 'VANTAGE', tag: 'VNTG',   points: 5975,  kills: 644,  deaths: 921, kothWins: 1, maxMembers: 8, trend: 'up' },
  { name: 'GRIMWARD', tag: 'GRIM',  points: 5210,  kills: 590,  deaths: 963, kothWins: 0, maxMembers: 8, trend: 'down' },
  { name: 'ASHFALL', tag: 'ASH',    points: 4680,  kills: 512,  deaths: 987, kothWins: 0, maxMembers: 8, trend: 'flat' },
]

/** Team accolades keyed by tag — same Award shape the API will serve. */
export const TEAM_AWARDS: Record<string, Award[]> = {
  NOVA: [
    { id: 's2-champions', label: 'Season 2 Champions', detail: 'Finished Team Top #1', tier: 'gold' },
    { id: 's1-runnerup', label: 'Season 1 Runner-Up', detail: 'Finished Team Top #2', tier: 'silver' },
    { id: 's2-sprints', label: 'S2 Sprint Kings', detail: 'Won three weekly sprints', tier: 'gold' },
  ],
  RELIC: [
    { id: 's1-champions', label: 'Season 1 Champions', detail: 'Finished Team Top #1', tier: 'gold' },
    { id: 's2-third', label: 'Season 2 Third Place', detail: 'Finished Team Top #3', tier: 'bronze' },
  ],
  ZENITH: [
    { id: 's1-third', label: 'Season 1 Third Place', detail: 'Finished Team Top #3', tier: 'bronze' },
    { id: 's2-koth', label: 'S2 KoTH Dominance', detail: 'Most KoTH wins on the map', tier: 'silver' },
  ],
  FERAL: [
    { id: 's2-sprint', label: 'S2 Sprint Winners', detail: 'Won two weekly sprints', tier: 'silver' },
  ],
}
