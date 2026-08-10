import { config } from '../config.js'

interface TurnstileResponse {
  success?: boolean
  'error-codes'?: string[]
}

/** When Turnstile secret is unset (local/dev), skip verification. */
export async function verifyTurnstile(token: string | null, ip: string): Promise<boolean> {
  if (!config.turnstileSecret) return true
  if (!token) return false
  const body = new URLSearchParams()
  body.set('secret', config.turnstileSecret)
  body.set('response', token)
  if (ip && ip !== 'unknown') body.set('remoteip', ip)
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  if (!res.ok) return false
  const data = (await res.json()) as TurnstileResponse
  return data.success === true
}
