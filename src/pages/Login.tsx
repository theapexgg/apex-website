import { useId, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { usePageMeta } from '../components/Seo'
import { useAuth } from '../components/AuthProvider'
import { SkinImg } from '../components/SkinImg'
import { fetchMe, getDiscordAuthUrl, loginWithPassword } from '../lib/auth'
import { ApiError } from '../lib/http'

const DiscordMark = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M20.33,1.523A19.849,19.849,0,0,0,15.379,0a13.6,13.6,0,0,0-.634,1.289,18.439,18.439,0,0,0-5.5,0A13.661,13.661,0,0,0,8.615,0,19.989,19.989,0,0,0,3.66,1.527,20,20,0,0,0,.1,15.141h0A19.958,19.958,0,0,0,6.175,18.19a14.667,14.667,0,0,0,1.3-2.1,12.915,12.915,0,0,1-2.048-.978c.172-.125.34-.253.5-.378a14.265,14.265,0,0,0,12.142,0c.164.134.332.262.5.378a12.965,12.965,0,0,1-2.052.98,14.534,14.534,0,0,0,1.3,2.1A19.868,19.868,0,0,0,23.9,15.143h0A19.993,19.993,0,0,0,20.33,1.523ZM8.013,12.4A2.3,2.3,0,0,1,5.852,10,2.281,2.281,0,0,1,8.009,7.6,2.272,2.272,0,0,1,10.173,10,2.292,2.292,0,0,1,8.013,12.4Zm7.974,0a2.292,2.292,0,0,1-2.16-2.4,2.281,2.281,0,0,1,2.16-2.4A2.266,2.266,0,0,1,18.144,10,2.291,2.291,0,0,1,15.987,12.4Z"
    />
  </svg>
)

const EyeOpen = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M2.5 12S6.5 5.5 12 5.5 21.5 12 21.5 12 17.5 18.5 12 18.5 2.5 12 2.5 12Z"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
  </svg>
)

const EyeOff = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M3 3l18 18M10.5 10.6A3 3 0 0 0 13.4 13.5M7.1 7.3C5 8.6 3.4 10.5 2.5 12c0 0 4 6.5 9.5 6.5 1.5 0 2.9-.4 4.1-1M16.8 15.6c1.3-1 2.4-2.3 3.2-3.6 0 0-4-6.5-9.5-6.5-.8 0-1.5.1-2.2.3"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
)

const Spinner = () => (
  <svg className="auth-spinner" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" opacity="0.25" fill="none" />
    <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
  </svg>
)

const IGN_RE = /^[A-Za-z0-9_]{3,16}$/

function errorCopy(code: string | null): string | null {
  if (!code) return null
  if (code === 'discord_failed' || code === 'missing_discord_code') return 'Discord sign-in did not finish. Try again.'
  if (code === 'discord_not_linked') return 'That Discord account is not linked yet — register with your IGN first.'
  return code.replace(/_/g, ' ')
}

export default function Login() {
  usePageMeta('Login | THE APEX', 'Sign in to your THE APEX website account.')
  const { available, setMe, refresh, me, loading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const ignId = useId()
  const passId = useId()

  const [ign, setIgn] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [ignFocus, setIgnFocus] = useState(false)
  const [passFocus, setPassFocus] = useState(false)
  const [error, setError] = useState<string | null>(errorCopy(params.get('error')))
  const [busy, setBusy] = useState<'discord' | 'password' | null>(null)

  const ignTrim = ign.trim()
  const ignOk = IGN_RE.test(ignTrim)
  const canPassword = ignOk && password.length > 0

  if (!loading && me) return <Navigate to="/account" replace />

  async function onDiscord() {
    setError(null)
    setBusy('discord')
    try {
      const url = await getDiscordAuthUrl()
      window.location.href = url
    } catch {
      setError('Discord login is not ready yet. Use password or register with your IGN.')
      setBusy(null)
    }
  }

  async function onPassword(e: FormEvent) {
    e.preventDefault()
    if (!canPassword || busy) return
    setError(null)
    setBusy('password')
    try {
      await loginWithPassword(ignTrim, password)
      const next = await fetchMe()
      setMe(next)
      await refresh()
      navigate('/account')
    } catch (err) {
      setError(err instanceof ApiError ? 'Invalid IGN or password.' : 'Login failed. Try again.')
      setBusy(null)
    }
  }

  return (
    <main className="auth-stage">
      <div className="auth-stage-bg" aria-hidden="true">
        <img className="auth-stage-photo" src="/ZeeResizer.png" alt="" />
        <div className="auth-stage-veil" />
      </div>

      <div className="auth-stage-inner">
        <header className="auth-head">
          <h1 className="auth-title">Sign in</h1>
          <p className="auth-tagline">Profile, team page, and account settings.</p>
        </header>

        {!available ? (
          <p className="auth-alert">Live API is offline in this preview — login unlocks with production data.</p>
        ) : (
          <div className="auth-sheet">
            {error ? (
              <p className="auth-alert" role="alert">
                {error}
              </p>
            ) : null}

            <section className="auth-path-block" aria-label="Discord sign-in">
              <button
                type="button"
                className="auth-btn auth-btn--discord"
                disabled={busy !== null}
                aria-busy={busy === 'discord'}
                onClick={() => void onDiscord()}
              >
                {busy === 'discord' ? <Spinner /> : <DiscordMark />}
                {busy === 'discord' ? 'Redirecting…' : 'Continue with Discord'}
              </button>
              <p className="auth-note">Fastest path — Discord must already be linked to your Minecraft account.</p>
            </section>

            <div className="auth-split" role="separator">
              <span>or password</span>
            </div>

            <form className="auth-panel" onSubmit={(e) => void onPassword(e)} noValidate>
              <div
                className={[
                  'auth-float',
                  'auth-float--ign',
                  ignFocus || ignTrim ? 'is-active' : '',
                  ignTrim && !ignOk ? 'is-invalid' : '',
                  ignOk ? 'is-ready' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className={`auth-float-face${ignOk ? ' is-live' : ''}`} aria-hidden="true">
                  {ignOk ? (
                    <SkinImg key={ignTrim} id={ignTrim} kind="face" size={64} alt="" width={40} height={40} />
                  ) : (
                    <span className="auth-float-face-empty" />
                  )}
                </div>
                <div className="auth-float-body">
                  <input
                    id={ignId}
                    value={ign}
                    onChange={(e) => setIgn(e.target.value.replace(/[^\w]/g, '').slice(0, 16))}
                    onFocus={() => setIgnFocus(true)}
                    onBlur={() => {
                      setIgnFocus(false)
                      setIgn((v) => v.trim())
                    }}
                    maxLength={16}
                    autoComplete="username"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder=" "
                    required
                    aria-invalid={Boolean(ignTrim && !ignOk)}
                    aria-describedby={`${ignId}-hint`}
                  />
                  <label htmlFor={ignId}>In-game name</label>
                </div>
                <p id={`${ignId}-hint`} className="auth-float-hint">
                  {ignTrim && !ignOk ? '3–16 letters, numbers, or _' : 'Exact Minecraft IGN on the server'}
                </p>
              </div>

              <div
                className={['auth-float', 'auth-float--pass', passFocus || password ? 'is-active' : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className="auth-float-body">
                  <input
                    id={passId}
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setPassFocus(true)}
                    onBlur={() => setPassFocus(false)}
                    autoComplete="current-password"
                    placeholder=" "
                    required
                  />
                  <label htmlFor={passId}>Password</label>
                  <button
                    type="button"
                    className="auth-float-eye"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff /> : <EyeOpen />}
                  </button>
                </div>
                <p className="auth-float-hint">Set under Account after you register</p>
              </div>

              <button
                type="submit"
                className="auth-btn auth-btn--fill"
                disabled={!canPassword || busy !== null}
                aria-busy={busy === 'password'}
              >
                {busy === 'password' ? (
                  <>
                    <Spinner />
                    Signing in…
                  </>
                ) : (
                  'Sign in with password'
                )}
              </button>
            </form>
          </div>
        )}

        <footer className="auth-foot-block">
          <p className="auth-foot">
            New here? <Link to="/register">Register with Minecraft</Link>
          </p>
        </footer>
      </div>
    </main>
  )
}
