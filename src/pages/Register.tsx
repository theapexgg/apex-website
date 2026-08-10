import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { usePageMeta } from '../components/Seo'
import { useAuth } from '../components/AuthProvider'
import {
  completeRegister,
  fetchMe,
  registerStatus,
  startRegister,
} from '../lib/auth'
import { ApiError } from '../lib/http'
import { SERVER_IP, TURNSTILE_SITE_KEY } from '../config'

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void; theme?: string },
      ) => string
      reset: (id?: string) => void
    }
  }
}

export default function Register() {
  usePageMeta('Register | THE APEX', 'Create a THE APEX website account with your Minecraft IGN.')
  const { available, setMe, refresh } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [ign, setIgn] = useState('')
  const [error, setError] = useState<string | null>(
    params.get('error') === 'discord_not_linked'
      ? 'Discord is not linked to a Minecraft account yet. Register with your IGN below.'
      : null,
  )
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{
    id: string
    code: string
    command: string
    hint: string
    expiresAt: number
  } | null>(null)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const turnstileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !turnstileRef.current || pending) return
    const scriptId = 'cf-turnstile'
    const mount = () => {
      if (!turnstileRef.current || !window.turnstile) return
      window.turnstile.render(turnstileRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'dark',
        callback: (token) => setTurnstileToken(token),
      })
    }
    if (document.getElementById(scriptId)) {
      mount()
      return
    }
    const script = document.createElement('script')
    script.id = scriptId
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = mount
    document.head.appendChild(script)
  }, [pending])

  useEffect(() => {
    if (!pending) return
    const id = window.setInterval(() => {
      void (async () => {
        try {
          const status = await registerStatus(pending.id)
          if (status.status === 'confirmed') {
            window.clearInterval(id)
            await completeRegister(pending.id)
            const me = await fetchMe()
            setMe(me)
            await refresh()
            navigate('/account?welcome=1')
          } else if (status.status === 'expired') {
            window.clearInterval(id)
            setError('Code expired. Start registration again.')
            setPending(null)
          } else if (status.code) {
            setPending((prev) =>
              prev ? { ...prev, code: status.code!, command: `/website ${status.code}` } : prev,
            )
          }
        } catch {
          /* keep polling */
        }
      })()
    }, 3000)
    return () => window.clearInterval(id)
  }, [pending, navigate, refresh, setMe])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const res = await startRegister(ign.trim(), turnstileToken)
      setPending({
        id: res.id,
        code: res.code,
        command: res.command,
        hint: res.hint,
        expiresAt: res.expiresAt,
      })
    } catch (err) {
      const body = err instanceof ApiError ? (err.body as { error?: string } | null) : null
      const map: Record<string, string> = {
        invalid_ign: 'Enter a valid Minecraft name.',
        player_not_found: 'That player has not joined the server yet.',
        already_registered: 'That account is already registered. Try logging in.',
        turnstile_failed: 'Bot check failed. Refresh and try again.',
        rate_limited: 'Too many attempts. Wait a minute and try again.',
      }
      setError(map[body?.error || ''] || 'Registration failed.')
    } finally {
      setBusy(false)
    }
  }

  function copyCommand() {
    if (!pending) return
    navigator.clipboard?.writeText(pending.command).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }).catch(() => {})
  }

  return (
    <main className="auth-stage">
      <div className="auth-stage-bg" aria-hidden="true">
        <img className="auth-stage-photo" src="/ZeeResizer.png" alt="" />
        <div className="auth-stage-veil" />
      </div>
      <div className="auth-stage-inner">
        <h1 className="auth-title">{pending ? 'Confirm ownership' : 'Register'}</h1>
        <p className="auth-tagline">
          {pending
            ? 'Prove you own this IGN on Realms — Hub will not work.'
            : 'Type your in-game name. Ownership is proven with a Realms command.'}
        </p>

        {!available ? (
          <p className="auth-alert">Live API is offline in this preview.</p>
        ) : !pending ? (
          <>
            <div className="auth-sheet">
              {error ? (
                <p className="auth-alert" role="alert">
                  {error}
                </p>
              ) : null}
              <form className="auth-panel" onSubmit={(e) => void onSubmit(e)}>
                <label className="auth-field">
                  <span>In-game name</span>
                  <input
                    value={ign}
                    onChange={(e) => setIgn(e.target.value)}
                    maxLength={16}
                    placeholder="Exact IGN on the server"
                    required
                    autoFocus
                  />
                </label>
                {TURNSTILE_SITE_KEY ? <div ref={turnstileRef} className="auth-turnstile" /> : null}
                <button type="submit" className="auth-btn auth-btn--fill" disabled={busy}>
                  {busy ? 'Starting…' : 'Continue'}
                </button>
              </form>
            </div>
            <p className="auth-foot">
              Already registered? <Link to="/login">Sign in</Link>
            </p>
          </>
        ) : (
          <div className="auth-sheet">
            {error ? (
              <p className="auth-alert" role="alert">
                {error}
              </p>
            ) : null}
            <ol className="auth-path">
              <li>
                Join <strong>Campaign</strong> or <strong>Gauntlet</strong> at <code>{SERVER_IP}</code>
              </li>
              <li>Run the command below in chat</li>
              <li>This page finishes login automatically</li>
            </ol>
            <button type="button" className="auth-command" onClick={copyCommand} title="Copy command">
              <span className="auth-command-label">{copied ? 'Copied' : 'Click to copy'}</span>
              <code>{pending.command}</code>
            </button>
            <p className="auth-note">{pending.hint}</p>
            <div className="auth-waiting" aria-live="polite">
              <span className="auth-waiting-dot" aria-hidden="true" />
              Waiting for in-game confirm…
            </div>
            <button type="button" className="auth-btn auth-btn--ghost auth-cancel" onClick={() => setPending(null)}>
              Start over
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
