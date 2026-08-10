import { useEffect, useState } from 'react'
import { Embers } from '../components/Embers'
import { usePageMeta } from '../components/Seo'
import { NEXT_SEASON, REALMS, SERVER_IP } from '../config'

const NEWS = [
  {
    tag: 'Launch',
    date: 'Aug 9',
    title: 'Season 3 Launches Friday, August 21',
    body: 'SOTW · 20:00 CEST · $1,200 prize pool · 8-man Teams.',
  },
  {
    tag: 'Update',
    date: 'Jul 30',
    title: 'Clans Renamed to Teams',
    body: 'Commands, GUIs, and boards now say Teams — aliases still work.',
  },
  {
    tag: 'Economy',
    date: 'Jul 26',
    title: 'Kill Payouts Removed',
    body: 'Cash flows through Team Top only — no individual kill bonuses.',
  },
]

const TEAMS = [
  { rank: 1, tag: 'VLT', name: 'Voltage', pts: '12,480' },
  { rank: 2, tag: 'NRX', name: 'Nerox', pts: '11,220' },
  { rank: 3, tag: 'AEG', name: 'Aegis', pts: '10,640' },
  { rank: 4, tag: 'SOL', name: 'Solstice', pts: '9,880' },
  { rank: 5, tag: 'KNY', name: 'Kainyx', pts: '9,120' },
]

const SECTIONS = [
  { id: 'clip-home', label: 'Homepage' },
  { id: 'clip-interior', label: 'Interior' },
  { id: 'clip-kit', label: 'Components' },
  { id: 'clip-embers', label: 'Embers' },
] as const

/**
 * Clip Frame deep dive — the store pick, expanded across homepage + interiors,
 * with Ember Rising (logo) and Ember Mint (page atmosphere).
 */
export default function Lab() {
  usePageMeta('Clip Frame Lab | APEX', 'Detailed Clip Frame theme preview — live site unchanged.')
  const [active, setActive] = useState<(typeof SECTIONS)[number]['id']>('clip-home')

  useEffect(() => {
    const nodes = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    if (!nodes.length) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!visible?.target?.id) return
        setActive(visible.target.id as (typeof SECTIONS)[number]['id'])
      },
      { rootMargin: '-30% 0px -50% 0px', threshold: [0.15, 0.35] },
    )
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="lab lab--clip">
      <header className="lab-hero">
        <p className="lab-kicker">Deep dive · store pick #03</p>
        <h1 className="lab-title">Clip Frame</h1>
        <p className="lab-lede">
          Apex clip-path geometry, solid black-700, inset gold outline that brightens on hover —
          plus the ember features you like: <strong>Ember Rising</strong> behind the logo,{' '}
          <strong>Ember Mint</strong> as soft cream atmosphere. Live site untouched.
        </p>
      </header>

      <nav className="lab-picker lab-picker--clip" aria-label="Clip Frame sections">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`lab-picker-btn${active === s.id ? ' is-active' : ''}`}
            onClick={() => jump(s.id)}
          >
            <span className="lab-picker-name">{s.label}</span>
          </button>
        ))}
      </nav>

      {/* ── Homepage ── */}
      <section className="lab-block" id="clip-home">
        <div className="lab-block-meta">
          <h2>Homepage</h2>
          <p>Full first screen + boards + realms — every surface on Clip Frame, embers live.</p>
        </div>
        <div className="lab-device lab-device--clip">
          <div className="clip-hdr">
            <div className="clip-bar">
              <span>Season 3 · $1,200 · {NEXT_SEASON.sotwShort}</span>
              <span className="clip-bar-link">Visit Store →</span>
            </div>
            <div className="clip-hdr-main">
              <Embers variant="logo" palette="mint" className="clip-embers-page" />
              <div className="clip-ext clip-ext--ip">
                <div className="clip-ext-copy">
                  <strong>{SERVER_IP}</strong>
                  <span>
                    Join <em>48</em> other people!
                  </span>
                </div>
                <i className="clip-ico" aria-hidden="true" />
              </div>
              <div className="clip-brand">
                <Embers variant="logo" palette="rising" className="clip-embers-logo" />
                <img src="/logo.png" alt="" width="120" height="120" />
                <span>THE APEX</span>
              </div>
              <div className="clip-ext clip-ext--dc">
                <i className="clip-ico clip-ico--dc" aria-hidden="true" />
                <div className="clip-ext-copy">
                  <strong>Discord</strong>
                  <span>
                    Join <em>62</em> other people!
                  </span>
                </div>
              </div>
            </div>
            <nav className="clip-nav" aria-label="Primary">
              {['Home', 'Leaderboards', 'Players', 'Vote', 'News', 'Map', 'Rules'].map((l) => (
                <span key={l} className={l === 'Home' ? 'is-on' : undefined}>
                  {l}
                </span>
              ))}
              <span className="clip-find">Find player</span>
            </nav>
          </div>

          <div className="clip-body">
            <section className="clip-hero">
              <p className="clip-kicker">Season {NEXT_SEASON.number}</p>
              <h3 className="clip-hero-brand">THE APEX</h3>
              <p className="clip-hero-title">Competitive KitPvP</p>
              <p className="clip-hero-sub">SOTW · {NEXT_SEASON.sotwLabel}</p>
              <div className="clip-cta">
                <span className="clip-btn clip-btn--solid">{SERVER_IP}</span>
                <span className="clip-btn clip-btn--gold">Join Discord</span>
                <span className="clip-btn clip-btn--ghost">Latest News</span>
              </div>
            </section>

            <section className="clip-sec">
              <div className="clip-sec-head">
                <div>
                  <p className="clip-eyebrow">Latest News</p>
                  <h4>Announcements</h4>
                </div>
                <span className="clip-more">View All →</span>
              </div>
              <div className="clip-grid-3">
                {NEWS.map((n, i) => (
                  <article key={n.title} className={`clip-card${i === 0 ? ' is-feat' : ''}`}>
                    <div className="clip-card-meta">
                      <span className="clip-tag">{n.tag}</span>
                      <time>{n.date}</time>
                    </div>
                    <h5>{n.title}</h5>
                    <p>{n.body}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="clip-sec clip-sec--split">
              <div>
                <div className="clip-sec-head">
                  <div>
                    <p className="clip-eyebrow">Team Top 5</p>
                    <h4>Leaderboard</h4>
                  </div>
                  <span className="clip-live">Live</span>
                </div>
                <div className="clip-panel">
                  {TEAMS.map((t) => (
                    <div
                      className="clip-row"
                      key={t.tag}
                      style={{ ['--fill' as string]: `${100 - (t.rank - 1) * 14}%` }}
                    >
                      <span className="clip-rank">#{t.rank}</span>
                      <span className="clip-team">
                        <b>[{t.tag}]</b> {t.name}
                      </span>
                      <span className="clip-pts">{t.pts}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="clip-sec-head">
                  <div>
                    <p className="clip-eyebrow">Season Payouts</p>
                    <h4>$1,200 Prize Pool</h4>
                  </div>
                </div>
                <div className="clip-prize">
                  <div className="clip-card">
                    <p className="clip-bucket-label">End of Map</p>
                    <p className="clip-bucket-val">$600 + credit</p>
                    <p className="clip-bucket-note">Team Top · {NEXT_SEASON.eotwShort}</p>
                  </div>
                  <div className="clip-card">
                    <p className="clip-bucket-label">Weekly Sprints</p>
                    <p className="clip-bucket-val">$600 total</p>
                    <p className="clip-bucket-note">Every Monday · 4 weeks</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="clip-sec">
              <div className="clip-sec-head">
                <div>
                  <p className="clip-eyebrow">The Network</p>
                  <h4>Two Realms. One Apex.</h4>
                </div>
                <span className="clip-more">Map Details →</span>
              </div>
              <div className="clip-grid-2">
                {REALMS.map((r) => (
                  <article className="clip-card clip-card--realm" key={r.name}>
                    <span className="clip-realm-tag">{r.tagline}</span>
                    <h5 className="clip-realm-name">{r.name}</h5>
                    <p>{r.description}</p>
                    <div className="clip-chips">
                      {r.facts.map((f) => (
                        <span key={f}>{f}</span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      </section>

      {/* ── Interior pages ── */}
      <section className="lab-block" id="clip-interior">
        <div className="lab-block-meta">
          <h2>Interior surfaces</h2>
          <p>Same Clip Frame language on news list, vote sites, map facts, and a profile strip.</p>
        </div>
        <div className="clip-interior">
          <div className="lab-device lab-device--clip clip-mini">
            <div className="clip-mini-head">
              <p className="clip-eyebrow">News</p>
              <h4>All Announcements</h4>
            </div>
            <div className="clip-news-list">
              {NEWS.map((n) => (
                <article className="clip-card clip-card--row" key={n.title}>
                  <span className="clip-tag">{n.tag}</span>
                  <div>
                    <h5>{n.title}</h5>
                    <p>{n.body}</p>
                  </div>
                  <span className="clip-arrow">→</span>
                </article>
              ))}
            </div>
          </div>

          <div className="lab-device lab-device--clip clip-mini">
            <div className="clip-mini-head">
              <p className="clip-eyebrow">Vote</p>
              <h4>Vote Sites</h4>
            </div>
            <div className="clip-grid-2">
              {['NameMC', 'Minecraft Servers', 'TopG', 'ServerList'].map((s, i) => (
                <article className={`clip-card${i === 0 ? ' is-feat' : ''}`} key={s}>
                  <h5>{s}</h5>
                  <p>Earn monthly voter rewards — rank 1–3 get store credit.</p>
                  <span className="clip-btn clip-btn--gold clip-btn--sm">Vote Now</span>
                </article>
              ))}
            </div>
          </div>

          <div className="lab-device lab-device--clip clip-mini">
            <div className="clip-mini-head">
              <p className="clip-eyebrow">Map</p>
              <h4>Map Facts</h4>
            </div>
            <div className="clip-grid-4">
              {[
                ['Duration', '4 Weeks'],
                ['Team Size', '8 Man'],
                ['Points / Kill', '4'],
                ['KoTH', '4 Daily'],
              ].map(([label, value]) => (
                <article className="clip-card clip-card--stat" key={label}>
                  <p className="clip-bucket-label">{label}</p>
                  <p className="clip-bucket-val">{value}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="lab-device lab-device--clip clip-mini">
            <div className="clip-mini-head">
              <p className="clip-eyebrow">Player</p>
              <h4>Profile strip</h4>
            </div>
            <div className="clip-profile">
              <div className="clip-card clip-profile-hero">
                <img className="clip-skin" src="https://mc-heads.net/avatar/Steve/64" alt="" width="64" height="64" />
                <div>
                  <h5>VoltageLead</h5>
                  <p>
                    <b>[VLT]</b> · Season {NEXT_SEASON.number}
                  </p>
                </div>
                <span className="clip-live">Online</span>
              </div>
              <div className="clip-grid-4">
                {[
                  ['Kills', '1,204'],
                  ['KDR', '1.49'],
                  ['Best Streak', '28'],
                  ['Votes', '62'],
                ].map(([label, value]) => (
                  <article className="clip-card clip-card--stat" key={label}>
                    <p className="clip-bucket-label">{label}</p>
                    <p className="clip-bucket-val">{value}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Component kit ── */}
      <section className="lab-block" id="clip-kit">
        <div className="lab-block-meta">
          <h2>Component kit</h2>
          <p>Hover the cards and buttons — inset gold outline is the Clip Frame signature.</p>
        </div>
        <div className="lab-device lab-device--clip clip-kit">
          <div className="clip-kit-row">
            <span className="clip-btn clip-btn--solid">Solid CTA</span>
            <span className="clip-btn clip-btn--gold">Gold Outline</span>
            <span className="clip-btn clip-btn--ghost">Ghost</span>
            <span className="clip-find">Find player</span>
          </div>
          <div className="clip-kit-row">
            <span className="clip-tag">Launch</span>
            <span className="clip-tag">Update</span>
            <span className="clip-live">Live</span>
            <span className="clip-chips">
              <span>4 Week Map</span>
              <span>8 Man Teams</span>
              <span>KoTH & Outposts</span>
            </span>
          </div>
          <div className="clip-grid-3">
            <article className="clip-card">
              <h5>Default card</h5>
              <p>Solid black-700 · inset gold 1px · clip-path CTA corners.</p>
            </article>
            <article className="clip-card is-feat">
              <h5>Featured card</h5>
              <p>Brighter inset outline at rest — hover pushes glow further.</p>
            </article>
            <article className="clip-card clip-card--realm">
              <span className="clip-realm-tag">Competitive KitPvP</span>
              <h5 className="clip-realm-name">CAMPAIGN</h5>
              <p>Same Clip Frame shell — realm name keeps the metal gradient.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ── Embers ── */}
      <section className="lab-block" id="clip-embers">
        <div className="lab-block-meta">
          <h2>Ember Rising · Ember Mint</h2>
          <p>
            Rising = classic gold/red sparks behind the logo. Mint = cream / face-gold only — softer page
            atmosphere. Clip Frame homepage above uses both together.
          </p>
        </div>
        <div className="clip-ember-pair">
          <div className="lab-device lab-device--clip clip-ember-demo">
            <p className="clip-ember-label">Ember Rising</p>
            <div className="clip-ember-stage">
              <Embers variant="logo" palette="rising" className="clip-embers-demo" />
              <img src="/logo.png" alt="" width="100" height="100" />
            </div>
            <p className="clip-ember-note">Gold + red sparks · clustered on the mark</p>
          </div>
          <div className="lab-device lab-device--clip clip-ember-demo">
            <p className="clip-ember-label">Ember Mint</p>
            <div className="clip-ember-stage">
              <Embers variant="logo" palette="mint" className="clip-embers-demo" />
              <img src="/logo.png" alt="" width="100" height="100" />
            </div>
            <p className="clip-ember-note">Cream #fce680 + face-gold · no red heat</p>
          </div>
        </div>
      </section>
    </div>
  )
}
