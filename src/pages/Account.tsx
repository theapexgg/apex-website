import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { usePageMeta } from '../components/Seo'
import { useAuth } from '../components/AuthProvider'
import { SkinImg } from '../components/SkinImg'
import { discordInviteUrl, setPassword } from '../lib/auth'
import { ApiError } from '../lib/http'
import { displayClanRole } from '../lib/format'
import { preferredSkinId } from '../lib/skin'

export default function Account() {
  usePageMeta('Account | THE APEX', 'Manage your THE APEX website account.')
  const { me, loading, available, logout } = useAuth()
  const [params] = useSearchParams()
  const [password, setPasswordValue] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [message, setMessage] = useState<string | null>(
    params.get('welcome') ? 'Welcome — your account is ready.' : null,
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!available) {
    return (
      <main className="page auth-page">
        <div className="auth-card">
          <h1>Account</h1>
          <p className="auth-lead">Live API is not connected in this preview build.</p>
        </div>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="page auth-page">
        <div className="auth-card">
          <p className="auth-lead">Loading…</p>
        </div>
      </main>
    )
  }

  if (!me) return <Navigate to="/login" replace />

  async function onSetPassword(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await setPassword(password, me!.hasPassword ? currentPassword : undefined)
      setMessage('Password saved. You can use IGN + password next time.')
      setPasswordValue('')
      setCurrentPassword('')
    } catch (err) {
      const body = err instanceof ApiError ? (err.body as { error?: string } | null) : null
      setError(
        body?.error === 'weak_password'
          ? 'Password must be 8–128 characters.'
          : body?.error === 'invalid_current_password'
            ? 'Current password is wrong.'
            : 'Could not save password.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-identity">
          <SkinImg id={preferredSkinId(me.uuid, me.ign)} kind="face" size={64} alt="" width={64} height={64} className="skin-head" />
          <div>
            <h1>{me.ign}</h1>
            <p className="auth-lead">Website account</p>
          </div>
        </div>

        {message ? <p className="auth-ok">{message}</p> : null}
        {error ? <p className="auth-error">{error}</p> : null}

        <section className="auth-section">
          <h2>Links</h2>
          <ul className="auth-meta">
            <li>
              Profile: <Link to={`/players/${encodeURIComponent(me.ign)}`}>{me.ign}</Link>
            </li>
            <li>Discord: {me.discordLinked ? 'Linked' : 'Not linked'}</li>
            {me.clan ? (
              <li>
                Team: <Link to={`/teams/${encodeURIComponent(me.clan.tag)}`}>{me.clan.tag}</Link> ({displayClanRole(me.clan.role)})
              </li>
            ) : (
              <li>Team: none</li>
            )}
            {me.leaderOfTag ? (
              <li>
                Leader tools: edit MOTD / background on{' '}
                <Link to={`/teams/${encodeURIComponent(me.leaderOfTag)}`}>/teams/{me.leaderOfTag}</Link>
              </li>
            ) : null}
          </ul>
          {!me.discordLinked ? (
            <p className="auth-hint">
              Link Discord in-game / bot first, then you can use Discord login.{' '}
              <a href={discordInviteUrl()} target="_blank" rel="noreferrer">
                Open Discord
              </a>
            </p>
          ) : null}
        </section>

        <section className="auth-section">
          <h2>{me.hasPassword ? 'Change password' : 'Set a password'}</h2>
          <p className="auth-hint">Optional — use IGN + password when Discord is unavailable.</p>
          <form className="auth-form" onSubmit={(e) => void onSetPassword(e)}>
            {me.hasPassword ? (
              <label>
                Current password
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
            ) : null}
            <label>
              New password
              <input
                type="password"
                value={password}
                onChange={(e) => setPasswordValue(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <button type="submit" className="btn btn-primary auth-btn" disabled={busy}>
              Save password
            </button>
          </form>
        </section>

        <button type="button" className="btn btn-ghost auth-btn" onClick={() => void logout()}>
          Log out
        </button>
      </div>
    </main>
  )
}
