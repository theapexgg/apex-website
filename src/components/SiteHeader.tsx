import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  DISCORD_GUILD_ID,
  DISCORD_URL,
  isSeasonLive,
  NEXT_SEASON,
  SERVER_IP,
  STORE_URL,
} from '../config'
import { useAuth } from './AuthProvider'
import { Embers } from './Embers'
import { PlayerSearch } from './PlayerSearch'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/leaderboards', label: 'Leaderboards' },
  { to: '/players', label: 'Players' },
  { to: '/vote', label: 'Vote' },
  { to: '/news', label: 'News' },
  { to: '/map', label: 'Map' },
  { to: '/payouts', label: 'Payouts' },
  { to: '/rules', label: 'Rules' },
]

function copyIp() {
  if (navigator.clipboard) navigator.clipboard.writeText(SERVER_IP).catch(() => {})
}

const MinecraftIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M4,2H20a2,2,0,0,1,2,2V20a2,2,0,0,1-2,2H4a2,2,0,0,1-2-2V4A2,2,0,0,1,4,2M6,6v4h4v2H8v6h2V16h4v2h2V12H14V10h4V6H14v4H10V6Z"
    />
  </svg>
)

const DiscordIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M20.33,1.523A19.849,19.849,0,0,0,15.379,0a13.6,13.6,0,0,0-.634,1.289,18.439,18.439,0,0,0-5.5,0A13.661,13.661,0,0,0,8.615,0,19.989,19.989,0,0,0,3.66,1.527,20,20,0,0,0,.1,15.141h0A19.958,19.958,0,0,0,6.175,18.19a14.667,14.667,0,0,0,1.3-2.1,12.915,12.915,0,0,1-2.048-.978c.172-.125.34-.253.5-.378a14.265,14.265,0,0,0,12.142,0c.164.134.332.262.5.378a12.965,12.965,0,0,1-2.052.98,14.534,14.534,0,0,0,1.3,2.1A19.868,19.868,0,0,0,23.9,15.143h0A19.993,19.993,0,0,0,20.33,1.523ZM8.013,12.4A2.3,2.3,0,0,1,5.852,10,2.281,2.281,0,0,1,8.009,7.6,2.272,2.272,0,0,1,10.173,10,2.292,2.292,0,0,1,8.013,12.4Zm7.974,0a2.292,2.292,0,0,1-2.16-2.4,2.281,2.281,0,0,1,2.16-2.4A2.266,2.266,0,0,1,18.144,10,2.291,2.291,0,0,1,15.987,12.4Z"
    />
  </svg>
)

function joinCountLabel(count: number | null, idle: string): ReactNode {
  if (count == null || count <= 0) return idle
  return (
    <>
      Join <em className="site-hdr-count">{count}</em> other people!
    </>
  )
}

function AuthNavLink() {
  const { me, loading, available } = useAuth()
  if (!available) return null
  if (loading) return <span className="site-hdr-nav-auth is-loading">…</span>
  if (me) {
    return (
      <NavLink to="/account" className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
        {me.ign}
      </NavLink>
    )
  }
  return (
    <NavLink to="/login" className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
      Login
    </NavLink>
  )
}

/** Site chrome aligned with store.theapex.gg — IP · logo · Discord + nav. */
export function SiteHeader({ onToggleDrawer, drawerOpen }: { onToggleDrawer: () => void; drawerOpen: boolean }) {
  const [copied, setCopied] = useState(false)
  const [online, setOnline] = useState<number | null>(null)
  const [discordOnline, setDiscordOnline] = useState<number | null>(null)
  const timer = useRef(0)
  const location = useLocation()
  const navBarRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const hoverToRef = useRef<string | null>(null)
  const [indicator, setIndicator] = useState({ x: 0, w: 0, ready: false })

  useEffect(() => {
    let cancelled = false

    const load = () => {
      fetch(`https://api.minetools.eu/ping/${SERVER_IP}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (cancelled || typeof data?.players?.online !== 'number') return
          setOnline(data.players.online)
        })
        .catch(() => {})

      fetch(`https://discord.com/api/guilds/${DISCORD_GUILD_ID}/widget.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (cancelled || typeof data?.presence_count !== 'number') return
          setDiscordOnline(data.presence_count)
        })
        .catch(() => {})
    }

    load()
    const id = window.setInterval(load, 60_000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [])

  const syncIndicator = () => {
    const bar = navBarRef.current
    const nav = navRef.current
    if (!bar || !nav) return

    const targetTo = hoverToRef.current
    let el: HTMLElement | null = null
    if (targetTo) el = nav.querySelector(`a[data-nav="${targetTo}"]`)
    if (!el) el = nav.querySelector('a.is-active')
    if (!el) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev))
      return
    }

    const barRect = bar.getBoundingClientRect()
    const linkRect = el.getBoundingClientRect()
    setIndicator({
      x: linkRect.left - barRect.left + linkRect.width / 2,
      w: linkRect.width,
      ready: true,
    })
  }

  useLayoutEffect(() => {
    hoverToRef.current = null
    const bar = navBarRef.current
    const nav = navRef.current
    if (!bar || !nav) return

    syncIndicator()

    const ro = new ResizeObserver(syncIndicator)
    ro.observe(bar)
    ro.observe(nav)
    window.addEventListener('resize', syncIndicator)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', syncIndicator)
    }
  }, [location.pathname])

  const onCopy = () => {
    copyIp()
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1400)
  }

  const announcement = isSeasonLive()
    ? `Season ${NEXT_SEASON.number} · $150 cash weekly · Top 3 paid`
    : `Season ${NEXT_SEASON.number} · $150 cash weekly · ${NEXT_SEASON.sotwShort}`

  const indicatorStyle = {
    '--x': `${indicator.x}px`,
    '--w': `${indicator.w}px`,
  } as CSSProperties

  return (
    <>
      <header className="site-hdr">
        <div className="site-hdr-bar">
          <div className="site-hdr-bar-inner">
            <p className="site-hdr-announcement">{announcement}</p>
            <a className="site-hdr-storeLink" href={STORE_URL} target="_blank" rel="noreferrer">
              Visit Store →
            </a>
          </div>
        </div>

        <div className="site-hdr-hero">
          <img className="site-hdr-bg" src="/ZeeResizer.png" alt="" aria-hidden="true" />
          <Embers variant="logo" palette="rising" className="site-hdr-embers" />
          <img className="site-hdr-logoBlur" src="/logo.png" alt="" aria-hidden="true" />

          <div className="site-hdr-hero-inner">
            <button type="button" className="site-hdr-ext site-hdr-server" onClick={onCopy} aria-label={`Copy ${SERVER_IP}`}>
              <div className="site-hdr-ext-copy">
                <h2 className="site-hdr-ext-title">{copied ? 'Copied!' : SERVER_IP}</h2>
                <p className="site-hdr-ext-sub">
                  {copied ? 'Click here to copy!' : joinCountLabel(online, 'Click here to copy!')}
                </p>
              </div>
              <span className="site-hdr-icon">
                <MinecraftIcon />
              </span>
            </button>

            <Link to="/" className="site-hdr-logo" aria-label="THE APEX — home">
              <img src="/logo.png" alt="THE APEX" width="208" height="208" />
            </Link>

            <a className="site-hdr-ext site-hdr-discord" href={DISCORD_URL} target="_blank" rel="noreferrer">
              <span className="site-hdr-icon">
                <DiscordIcon />
              </span>
              <div className="site-hdr-ext-copy">
                <h2 className="site-hdr-ext-title">Discord</h2>
                <p className="site-hdr-ext-sub">{joinCountLabel(discordOnline, 'Join the community')}</p>
              </div>
            </a>

            <button
              type="button"
              className={`site-hdr-menuBtn${drawerOpen ? ' is-open' : ''}`}
              aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={drawerOpen}
              onClick={onToggleDrawer}
            >
              <span>{drawerOpen ? 'Close' : 'Menu'}</span>
              <i aria-hidden="true">
                <span />
                <span />
                <span />
              </i>
            </button>
          </div>
        </div>
      </header>

      {/* Outside <header> so sticky can pin for the full page scroll */}
      <div className="site-hdr-nav" ref={navBarRef}>
        <div className="site-hdr-nav-inner">
          <nav
            aria-label="Primary"
            ref={navRef}
            onMouseLeave={() => {
              hoverToRef.current = null
              syncIndicator()
            }}
          >
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                data-nav={item.to}
                className={({ isActive }) => (isActive ? 'is-active' : undefined)}
                onMouseEnter={() => {
                  hoverToRef.current = item.to
                  syncIndicator()
                }}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="site-hdr-nav-tools">
            <PlayerSearch variant="header" />
            <AuthNavLink />
          </div>
        </div>
        <span
          className={`site-hdr-nav-indicator${indicator.ready ? ' is-ready' : ''}`}
          aria-hidden="true"
          style={indicatorStyle}
        />
      </div>
    </>
  )
}
