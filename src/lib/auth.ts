import { API_BASE, DISCORD_URL } from '../config'
import { ApiError, apiClient } from './http'

export interface MeResponse {
  uuid: string
  ign: string
  discordLinked: boolean
  discordId: string | null
  hasPassword: boolean
  awardOrder: string[]
  featuredAwardId: string | null
  leaderOfTag: string | null
  clan: { name: string; tag: string; role: string } | null
}

export interface RegisterStartResponse {
  ok: true
  id: string
  code: string
  ign: string
  expiresAt: number
  realmsOnly: true
  command: string
  hint: string
}

export function authAvailable(): boolean {
  return API_BASE.length > 0
}

export async function fetchMe(): Promise<MeResponse | null> {
  if (!API_BASE) return null
  try {
    return await apiClient.get<MeResponse>('/api/me', { credentials: 'include' })
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null
    throw err
  }
}

export async function getDiscordAuthUrl(): Promise<string> {
  const res = await apiClient.get<{ url: string }>('/api/auth/discord/url')
  return res.url
}

export async function loginWithDiscordCode(code: string) {
  return apiClient.post<{ ok: true; uuid: string; ign: string }>('/api/auth/discord', { code })
}

export async function startRegister(ign: string, turnstileToken: string | null) {
  return apiClient.post<RegisterStartResponse>('/api/auth/register', { ign, turnstileToken })
}

export async function registerStatus(id: string) {
  return apiClient.get<{
    ok: boolean
    status?: 'pending' | 'confirmed' | 'expired'
    code?: string
    expiresAt?: number
    uuid?: string
    ign?: string
    error?: string
  }>(`/api/auth/register/${encodeURIComponent(id)}/status`)
}

export async function completeRegister(id: string) {
  return apiClient.post<{ ok: true; uuid: string; ign: string }>(
    `/api/auth/register/${encodeURIComponent(id)}/complete`,
  )
}

export async function loginWithPassword(ign: string, password: string) {
  return apiClient.post<{ ok: true; uuid: string; ign: string }>('/api/auth/password/login', {
    ign,
    password,
  })
}

export async function setPassword(password: string, currentPassword?: string) {
  return apiClient.post<{ ok: true }>('/api/auth/password/set', { password, currentPassword })
}

export async function logout() {
  return apiClient.post<{ ok: true }>('/api/auth/logout')
}

export async function saveAwardPrefs(awardOrder: string[], featuredAwardId: string | null) {
  return apiClient.patch<{ ok: true }>('/api/me/awards', { awardOrder, featuredAwardId })
}

export async function saveTeamPage(
  tag: string,
  patch: { backgroundUrl?: string | null; motd?: string | null; featuredAwardId?: string | null },
) {
  return apiClient.patch<{ ok: true }>(`/api/teams/${encodeURIComponent(tag)}/page`, patch)
}

export function discordInviteUrl(): string {
  return DISCORD_URL
}
