import { createHash, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { config } from '../config.js'

export function requestId(req: IncomingMessage): string {
  const existing = req.headers['x-request-id']
  return typeof existing === 'string' && existing.length <= 80 ? existing : randomUUID()
}

export function clientIp(req: IncomingMessage): string {
  if (config.trustProxy) {
    const forwarded = req.headers['x-forwarded-for']
    if (typeof forwarded === 'string') return forwarded.split(',')[0]?.trim() || 'unknown'
  }
  return req.socket.remoteAddress || 'unknown'
}

export function applyHeaders(req: IncomingMessage, res: ServerResponse, id: string): void {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : ''
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Accept, Content-Type, If-None-Match, X-Request-Id, X-Api-Secret',
  )
  res.setHeader('Access-Control-Max-Age', '86400')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'")
  res.setHeader('X-Request-Id', id)
}

/** Allow configured origins plus any https://*.theapex.gg site host. */
function isAllowedOrigin(origin: string): boolean {
  if (config.corsOrigins.has(origin)) return true
  try {
    const url = new URL(origin)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
    const host = url.hostname.toLowerCase()
    return host === 'theapex.gg' || host.endsWith('.theapex.gg') || host === 'localhost' || host === '127.0.0.1'
  } catch {
    return false
  }
}

export function sendJson(req: IncomingMessage, res: ServerResponse, status: number, payload: unknown): void {
  if (res.writableEnded) return
  const body = JSON.stringify(payload)
  const tag = `W/\"${createHash('sha256').update(body).digest('base64url').slice(0, 24)}\"`
  const cacheableGet = status === 200 && (req.method || 'GET').toUpperCase() === 'GET' && !String(req.url || '').includes('/auth') && !String(req.url || '').includes('/me')
  if (req.headers['if-none-match'] === tag && cacheableGet) {
    res.statusCode = 304
    res.end()
    return
  }
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', cacheableGet ? 'public, max-age=5, stale-while-revalidate=20' : 'no-store')
  if (cacheableGet) res.setHeader('ETag', tag)
  res.end(body)
}

export function textParam(value: string | null, maxLength: number): string | null {
  if (value === null) return null
  const cleaned = value.trim()
  if (!cleaned || cleaned.length > maxLength) return null
  return cleaned
}

export function intParam(value: string | null, fallback: number, min: number, max: number): number {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.max(min, Math.min(max, parsed))
}
