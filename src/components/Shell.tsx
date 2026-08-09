import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { DISCORD_URL, IS_LIVE_DATA, isSeasonLive, NEXT_SEASON, SERVER_IP, STORE_URL } from '../config'
import { CopyIpButton } from './CopyIp'
import { Embers } from './Embers'
import { PlayerSearch } from './PlayerSearch'

const NAV = [
  { to: '/leaderboards', label: 'Leaderboards' },
  { to: '/players', label: 'Players' },
  { to: '/vote', label: 'Vote' },
  { to: '/news', label: 'News' },
  { to: '/map', label: 'Map' },
  { to: '/rules', label: 'Rules' },
]

const STORE_NAV = { href: STORE_URL, label: 'Store' }

function Logo() {
  return (
    <Link to="/" className="logo" aria-label="The Apex — home">
      <img src="/logo.png" alt="THE APEX" width="38" height="38" />
    </Link>
  )
}

function Topbar({ onToggleDrawer, drawerOpen }: { onToggleDrawer: () => void; drawerOpen: boolean }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`topbar${scrolled ? ' is-scrolled' : ''}`}>
      <div className="topbar-inner">
        <Logo />
        <nav className="top-links" aria-label="Primary">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              {item.label}
            </NavLink>
          ))}
          <a href={STORE_NAV.href} target="_blank" rel="noreferrer">
            {STORE_NAV.label}
          </a>
        </nav>
        <div className="top-right">
          <PlayerSearch variant="header" />
          <div className={`status-pill${IS_LIVE_DATA || isSeasonLive() ? '' : ' preview'}`}>
            <span className="dot" aria-hidden="true" />
            {IS_LIVE_DATA
              ? 'Online'
              : isSeasonLive()
                ? `Season ${NEXT_SEASON.number} Live`
                : `Season ${NEXT_SEASON.number} Soon`}
          </div>
          <CopyIpButton />
          <button
            type="button"
            className="nav-burger"
            aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={drawerOpen}
            onClick={onToggleDrawer}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  )
}

function Drawer({ onClose }: { onClose: () => void }) {
  return (
    <div className="drawer" role="dialog" aria-label="Site menu">
      <NavLink to="/" onClick={onClose} end>
        Home
      </NavLink>
      {NAV.map((item) => (
        <NavLink key={item.to} to={item.to} onClick={onClose} className={({ isActive }) => (isActive ? 'active' : '')}>
          {item.label}
        </NavLink>
      ))}
      <a href={STORE_NAV.href} target="_blank" rel="noreferrer" onClick={onClose}>
        {STORE_NAV.label}
      </a>
      <div className="drawer-ctas">
        <a className="btn btn-solid" href={DISCORD_URL} target="_blank" rel="noreferrer">
          Join Discord
        </a>
        <a className="btn btn-gold" href={STORE_URL} target="_blank" rel="noreferrer">
          Store
        </a>
      </div>
    </div>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <img className="footer-watermark" src="/logo.png" alt="" aria-hidden="true" loading="lazy" />
      <div className="footer-top">
        <div className="footer-brand">
          <div className="logo">
            <img src="/logo.png" alt="THE APEX" width="46" height="46" loading="lazy" />
          </div>
          <p>
            Competitive KitPvP network built for skilled, organized Teams. Free to play, low-P2W,
            Europe-hosted.
          </p>
        </div>
        <div className="footer-links">
          <div className="footer-col">
            <h4>Server</h4>
            <Link to="/leaderboards">Leaderboards</Link>
            <Link to="/players">Players</Link>
            <Link to="/map">Map Info</Link>
            <Link to="/news">News</Link>
          </div>
          <div className="footer-col">
            <h4>Community</h4>
            <a href={DISCORD_URL} target="_blank" rel="noreferrer">
              Discord
            </a>
            <a href={STORE_URL} target="_blank" rel="noreferrer">
              Store
            </a>
            <Link to="/vote">Vote</Link>
            <Link to="/rules">Rules</Link>
            <Link to="/staff">Staff</Link>
          </div>
          <div className="footer-col">
            <h4>Legal</h4>
            <Link to="/legal/terms">Terms of Service</Link>
            <Link to="/legal/privacy">Privacy Policy</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom-wrap">
        <div className="footer-bottom">
          <span>&copy; 2026 The Apex Network. Not affiliated with Mojang or Microsoft.</span>
          <span className="footer-ip">{SERVER_IP}</span>
        </div>
      </div>
    </footer>
  )
}

/** App frame: atmosphere layers, topbar, mobile drawer, footer, scroll restore. */
export function Shell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setDrawerOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerOpen])

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Embers />
      <div className="smoke left" aria-hidden="true" />
      <div className="smoke right" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="grid-overlay" aria-hidden="true" />

      <Topbar onToggleDrawer={() => setDrawerOpen((v) => !v)} drawerOpen={drawerOpen} />
      {drawerOpen && <Drawer onClose={() => setDrawerOpen(false)} />}

      <div className="page" id="main-content">
        <Outlet />
      </div>
      <Footer />
    </>
  )
}
