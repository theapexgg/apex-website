import { API_BASE } from '../config'
import { skinBodyUrl, skinBust3dUrl, skinHeadUrl } from './format'

/** MCStats only accepts UUID / texture id / shorthands — not plain usernames. */
export function isSkinUuid(id: string): boolean {
  const s = id.trim()
  if (!s) return false
  if (/^(steve|alex)$/i.test(s)) return true
  return /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(s)
}

const uuidByName = new Map<string, string>()
const inflight = new Map<string, Promise<string | null>>()

/** Seed cache from leaderboard rows (and similar) so boards skip network lookups. */
export function rememberSkinUuid(name: string | undefined, uuid: string | undefined): void {
  if (!name?.trim() || !uuid || !isSkinUuid(uuid)) return
  uuidByName.set(name.trim().toLowerCase(), uuid.trim())
}

export function cachedSkinUuid(nameOrUuid: string): string | undefined {
  const id = nameOrUuid.trim()
  if (!id) return undefined
  if (isSkinUuid(id)) return id
  return uuidByName.get(id.toLowerCase())
}

/**
 * Resolve a Minecraft username to a UUID for skins.mcstats.com.
 * Prefers our API, then playerdb (same resolver MCStats’ own site uses).
 */
export async function resolveSkinUuid(nameOrUuid: string): Promise<string | null> {
  const id = nameOrUuid.trim()
  if (!id) return null
  if (isSkinUuid(id)) return id

  const key = id.toLowerCase()
  const cached = uuidByName.get(key)
  if (cached) return cached

  const pending = inflight.get(key)
  if (pending) return pending

  const job = (async (): Promise<string | null> => {
    if (API_BASE) {
      try {
        const res = await fetch(`${API_BASE}/api/players/${encodeURIComponent(id)}`)
        if (res.ok) {
          const data = (await res.json()) as { uuid?: string }
          if (data.uuid && isSkinUuid(data.uuid)) {
            uuidByName.set(key, data.uuid)
            return data.uuid
          }
        }
      } catch {
        /* fall through */
      }
    }

    try {
      const res = await fetch(`https://playerdb.co/api/player/minecraft/${encodeURIComponent(id)}`)
      if (res.ok) {
        const data = (await res.json()) as { data?: { player?: { id?: string } } }
        const uuid = data?.data?.player?.id
        if (uuid && isSkinUuid(uuid)) {
          uuidByName.set(key, uuid)
          return uuid
        }
      }
    } catch {
      /* ignore */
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
  const urls = [
    `https://mc-heads.net/skin/${encodeURIComponent(raw)}`,
    `https://crafthead.net/skin/${encodeURIComponent(raw)}`,
  ]
  if (isSkinUuid(raw)) {
    urls.unshift(`https://crafatar.com/skins/${encodeURIComponent(raw)}`)
  }
  return urls
}

export function capeTextureUrl(uuid: string): string {
  return `https://crafatar.com/capes/${encodeURIComponent(uuid.trim())}`
}
