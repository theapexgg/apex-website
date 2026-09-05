import { API_BASE } from '../config'
import { skinBodyUrl, skinBust3dUrl, skinHeadUrl } from './format'

const UUID_HEX = /^[0-9a-f]{32}$/i

function uuidHex(id: string): string | null {
  const hex = id.trim().replace(/-/g, '').toLowerCase()
  return UUID_HEX.test(hex) ? hex : null
}

export function normalizeUuid(id: string): string {
  const hex = uuidHex(id)
  if (!hex) return id.trim()
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** Any 32-char UUID (Mojang or offline). */
export function isSkinUuid(id: string): boolean {
  return uuidHex(id) != null
}

/**
 * Mojang online-mode UUIDs are version 4. Offline-mode (cracked) UUIDs are
 * version 3 — skin CDNs treat those as missing and return Steve/Alex.
 */
export function isMojangUuid(id: string): boolean {
  const hex = uuidHex(id)
  return hex != null && hex[12] === '4'
}

/** Prefer a real Mojang UUID; otherwise the username so CDNs can look it up. */
export function preferredSkinId(uuid?: string, name?: string): string {
  if (uuid && isMojangUuid(uuid)) return normalizeUuid(uuid)
  return name?.trim() || ''
}

const uuidByName = new Map<string, string>()
const inflight = new Map<string, Promise<string | null>>()

/** Seed cache from leaderboard rows (and similar) so boards skip network lookups. */
export function rememberSkinUuid(name: string | undefined, uuid: string | undefined): void {
  if (!name?.trim() || !uuid || !isMojangUuid(uuid)) return
  uuidByName.set(name.trim().toLowerCase(), normalizeUuid(uuid))
}

export function cachedSkinUuid(nameOrUuid: string): string | undefined {
  const id = nameOrUuid.trim()
  if (!id) return undefined
  if (isMojangUuid(id)) return normalizeUuid(id)
  return uuidByName.get(id.toLowerCase())
}

async function lookupMojangUuid(name: string): Promise<string | null> {
  const tryParse = async (url: string, pick: (data: unknown) => string | undefined) => {
    const res = await fetch(url)
    if (!res.ok) return null
    const uuid = pick(await res.json())
    return uuid && isMojangUuid(uuid) ? normalizeUuid(uuid) : null
  }

  const lookups = [
    () =>
      tryParse(`https://playerdb.co/api/player/minecraft/${encodeURIComponent(name)}`, (data) => {
        const row = data as { data?: { player?: { id?: string; raw_id?: string } } }
        return row.data?.player?.id || row.data?.player?.raw_id
      }),
    () =>
      tryParse(`https://api.ashcon.app/mojang/v2/user/${encodeURIComponent(name)}`, (data) => {
        return (data as { uuid?: string }).uuid
      }),
    () =>
      tryParse(`https://crafthead.net/profile/${encodeURIComponent(name)}`, (data) => {
        return (data as { id?: string }).id
      }),
  ]

  for (const lookup of lookups) {
    try {
      const uuid = await lookup()
      if (uuid) return uuid
    } catch {
      /* next host */
    }
  }
  return null
}

/**
 * Resolve a Minecraft username to a Mojang UUID for skin CDNs.
 * Offline (v3) UUIDs from the game API are ignored — they render as Steve.
 */
export async function resolveSkinUuid(nameOrUuid: string): Promise<string | null> {
  const id = nameOrUuid.trim()
  if (!id) return null
  if (isMojangUuid(id)) return normalizeUuid(id)

  const key = id.toLowerCase()
  const cached = uuidByName.get(key)
  if (cached) return cached

  const pending = inflight.get(key)
  if (pending) return pending

  const job = (async (): Promise<string | null> => {
    const mojang = await lookupMojangUuid(id)
    if (mojang) {
      uuidByName.set(key, mojang)
      return mojang
    }

    if (API_BASE) {
      try {
        const res = await fetch(`${API_BASE}/api/players/${encodeURIComponent(id)}`)
        if (res.ok) {
          const data = (await res.json()) as { uuid?: string }
          if (data.uuid && isMojangUuid(data.uuid)) {
            const uuid = normalizeUuid(data.uuid)
            uuidByName.set(key, uuid)
            return uuid
          }
        }
      } catch {
        /* ignore */
      }
    }

    return null
  })().finally(() => inflight.delete(key))

  inflight.set(key, job)
  return job
}

export type SkinKind = 'face' | 'body' | 'bust'

export function skinSrcForUuid(kind: SkinKind, uuid: string, size?: number): string {
  if (kind === 'face') return skinHeadUrl(uuid, size ?? 32)
  if (kind === 'bust') return skinBust3dUrl(uuid, size)
  return skinBodyUrl(uuid, size)
}

/** Raw 64×64 (or 64×32) skin PNG for WebGL. Username or UUID — tried in order. */
export function skinTextureCandidates(id: string): string[] {
  const raw = id.trim()
  if (!raw) return []
  const encoded = encodeURIComponent(raw)
  const urls = [
    `https://mc-heads.net/skin/${encoded}`,
    `https://crafthead.net/skin/${encoded}`,
    `https://minotar.net/skin/${encoded}`,
  ]
  if (isMojangUuid(raw)) {
    urls.unshift(`https://crafatar.com/skins/${encodeURIComponent(normalizeUuid(raw))}`)
  }
  return urls
}

export function capeTextureUrl(uuid: string): string {
  return `https://crafatar.com/capes/${encodeURIComponent(normalizeUuid(uuid))}`
}
