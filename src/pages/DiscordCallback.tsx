import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { usePageMeta } from '../components/Seo'
import { useAuth } from '../components/AuthProvider'
import { fetchMe, loginWithDiscordCode } from '../lib/auth'
import { ApiError } from '../lib/http'

export default function DiscordCallback() {
  usePageMeta('Discord Login | THE APEX', 'Completing Discord login.')
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { setMe, refresh } = useAuth()
  const [message, setMessage] = useState('Signing in with Discord…')

  useEffect(() => {
    const code = params.get('code')
    if (!code) {
      navigate('/login?error=missing_discord_code')
      return
    }
    void (async () => {
      try {
        await loginWithDiscordCode(code)
        const me = await fetchMe()
        setMe(me)
        await refresh()
        navigate('/account')
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          navigate('/register?error=discord_not_linked')
          return
        }
        setMessage('Discord login failed. Try again.')
        window.setTimeout(() => navigate('/login?error=discord_failed'), 1600)
      }
    })()
  }, [params, navigate, refresh, setMe])

  return (
    <main className="page auth-page">
      <div className="auth-card">
        <h1>Discord</h1>
        <p className="auth-lead">{message}</p>
        <p className="auth-foot">
          <Link to="/login">Back to login</Link>
        </p>
      </div>
    </main>
  )
}
