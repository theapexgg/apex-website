import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { DISCORD_URL, SERVER_IP, STORE_URL } from '../config'
import { useAuth } from './AuthProvider'
import { Embers } from './Embers'
import { SiteHeader } from './SiteHeader'

const NAV = [
  { to: '/leaderboards', label: 'Leaderboards' },
  { to: '/players', label: 'Players' },
  { to: '/vote', label: 'Vote' },
  { to: '/news', label: 'News' },
  { to: '/map', label: 'Map' },
  { to: '/payouts', label: 'Payouts' },
  { to: '/rules', label: 'Rules' },
]

function Drawer({ onClose }: { onClose: () => void }) {
  const { me, available } = useAuth()
  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label="Site menu">
      <div className="drawer-head">
        <span className="drawer-brand">THE APEX</span>
        <button type="button" className="drawer-close" onClick={onClose} aria-label="Close menu">
          Close
        </button>
      </div>
      <nav className="drawer-nav" aria-label="Mobile">
        <NavLink to="/" onClick={onClose} end>
          Home
        </NavLink>
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} onClick={onClose} className={({ isActive }) => (isActive ? 'active' : '')}>
            {item.label}
          </NavLink>
        ))}
        {available ? (
          <NavLink to={me ? '/account' : '/login'} onClick={onClose}>
            {me ? me.ign : 'Login'}
          </NavLink>
        ) : null}
        <a href={STORE_URL} target="_blank" rel="noreferrer" onClick={onClose}>
          Store
        </a>
      </nav>
      <div className="drawer-ctas">
        <button type="button" className="btn btn-outline" onClick={() => { navigator.clipboard?.writeText(SERVER_IP).catch(() => {}); onClose() }}>
          Copy IP
        </button>
        <a className="btn btn-solid" href={DISCORD_URL} target="_blank" rel="noreferrer" onClick={onClose}>
          Join Discord
        </a>
        <a className="btn btn-gold" href={STORE_URL} target="_blank" rel="noreferrer" onClick={onClose}>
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
            <img src="/logo.png" alt="" width="46" height="46" loading="lazy" />
            <span className="footer-name">THE APEX</span>
          </div>
          <p>A competitive Teams and KitPvP network. Prize seasons, hosted in Europe. 1.8.9 — play.theapex.gg</p>
        </div>
        <div className="footer-links">
          <div className="footer-col">
            <h4>Server</h4>
            <Link to="/leaderboards">Leaderboards</Link>
            <Link to="/players">Players</Link>
            <Link to="/map">Map</Link>
            <Link to="/payouts">Payouts</Link>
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
            <Link to="/legal/terms">Terms</Link>
            <Link to="/legal/privacy">Privacy</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom-wrap">
        <div className="footer-bottom">
          <span>&copy; 2026 THE APEX. Not affiliated with Mojang or Microsoft.</span>
          <span className="footer-ip">{SERVER_IP}</span>
        </div>
      </div>
    </footer>
  )
}

/** App frame: atmosphere, store-matched header, drawer, footer. */
export function Shell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setReady(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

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
    <div className={`site-shell${ready ? ' is-ready' : ''}`}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Embers palette="mint" />
      <div className="smoke left" aria-hidden="true" />
      <div className="smoke right" aria-hidden="true" />
      <div className="aura" aria-hidden="true">
        <div className="aura-bloom aura-bloom--a" />
        <div className="aura-bloom aura-bloom--b" />
        <div className="aura-bloom aura-bloom--c" />
      </div>
      <div className="light-sweep" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="grid-overlay" aria-hidden="true" />

      <SiteHeader onToggleDrawer={() => setDrawerOpen((v) => !v)} drawerOpen={drawerOpen} />
      {drawerOpen && <Drawer onClose={() => setDrawerOpen(false)} />}

      <div className="page page-enter" id="main-content" key={location.pathname}>
        <Outlet />
      </div>
      <Footer />
    </div>
  )
}
