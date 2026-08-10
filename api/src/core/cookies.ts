import type { IncomingMessage, ServerResponse } from 'node:http'
import { config } from '../config.js'

export const SESSION_COOKIE = 'apex_session'

export function parseCookies(req: IncomingMessage): Record<string, string> {
  const header = req.headers.cookie
  if (!header || typeof header !== 'string') return {}
  const out: Record<string, string> = {}
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (!key) continue
    try {
      out[key] = decodeURIComponent(value)
    } catch {
      out[key] = value
    }
  }
  return out
}

export function setSessionCookie(res: ServerResponse, token: string, maxAgeSec: number): void {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.trunc(maxAgeSec))}`,
  ]
  if (config.cookieSecure) parts.push('Secure')
  if (config.cookieDomain) parts.push(`Domain=${config.cookieDomain}`)
  res.setHeader('Set-Cookie', parts.join('; '))
}

export function clearSessionCookie(res: ServerResponse): void {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0']
  if (config.cookieSecure) parts.push('Secure')
  if (config.cookieDomain) parts.push(`Domain=${config.cookieDomain}`)
  res.setHeader('Set-Cookie', parts.join('; '))
}
