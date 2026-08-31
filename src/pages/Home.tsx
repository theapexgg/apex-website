import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BoardError,
  BoardSkeleton,
  nextGlobalRefreshAt,
  StatBoard,
  TeamBoard,
  VoteBoard,
} from '../components/Boards'
import { IpBox } from '../components/CopyIp'
import { LaunchLine } from '../components/Countdown'
import { Reveal } from '../components/Reveal'
import { DEFAULT_PAGE_DESCRIPTION, usePageMeta } from '../components/Seo'
import {
  DISCORD_URL,
  isSeasonLive,
  NEXT_SEASON,
  REALMS,
  SEASON_CREDIT,
  SPRINT_SCHEDULE,
  WEEKLY_CASH,
  WEEKLY_PRIZES,
} from '../config'
import { formatPayoutClock } from '../components/MapRace'
import { getLeaderboards, getNews } from '../lib/api'
import { formatDate, formatNumber } from '../lib/format'
import { rememberSkinUuid } from '../lib/skin'
import { useAsync } from '../lib/useAsync'

export default function Home() {
  usePageMeta('APEX Network', DEFAULT_PAGE_DESCRIPTION)

  const [refreshTick, setRefreshTick] = useState(0)
  const boards = useAsync(getLeaderboards, `home-boards-${refreshTick}`)
  const news = useAsync(getNews, 'home-news')

  useEffect(() => {
    const data = boards.data
    if (!data) return
    for (const row of data.kills) rememberSkinUuid(row.name, row.uuid)
    for (const row of data.killstreaks) rememberSkinUuid(row.name, row.uuid)
    for (const row of data.votes) rememberSkinUuid(row.name, row.uuid)
  }, [boards.data])

  useEffect(() => {
    let target = nextGlobalRefreshAt()
    const id = window.setInterval(() => {
      if (Date.now() < target) return
      setRefreshTick((n) => n + 1)
      target = nextGlobalRefreshAt()
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  // Flips the hero from countdown to "live" the second SOTW hits, without a reload.
  const [live, setLive] = useState(isSeasonLive)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (live) return
    const id = window.setInterval(() => {
      if (isSeasonLive()) {
        setLive(true)
        window.clearInterval(id)
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [live])

  useEffect(() => {
    if (!live) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [live])

  const seasonCash = WEEKLY_CASH * WEEKLY_PRIZES.weeks
  const nextSprint = SPRINT_SCHEDULE.find((s) => now < new Date(`${s.payoutIso}T00:00:00+02:00`).getTime())
  const nextWeek = nextSprint?.week ?? null
  const payoutLeft = nextSprint
    ? formatPayoutClock(new Date(`${nextSprint.payoutIso}T00:00:00+02:00`).getTime() - now)
    : null

  return (
    <>
      {/* ── Hero (compact — countdown, IP, Discord; announcements sit right below) ── */}
      <main className="hero hero--compact">
        <div className="hero-stage">
          {live ? (
            <>
              <p className="launch-kicker">
                Season {NEXT_SEASON.number}
                {nextWeek != null ? ` · Week ${nextWeek}` : ''}
              </p>
              <h1 className="launch-live-title">
                <span className="dot" aria-hidden="true" />
                On the Track
              </h1>
              <p className="launch-date">
                {payoutLeft ? (
                  <>
                    Monday in <strong>{payoutLeft}</strong>
                    {' · '}${WEEKLY_CASH} cash to first
                  </>
                ) : (
                  <>Top three paid every Monday · ${WEEKLY_CASH} cash to first</>
                )}
                {' · '}
                <Link to="/map">See the race</Link>
              </p>
            </>
          ) : (
            <>
              <LaunchLine target={NEXT_SEASON.sotw} label={`Season ${NEXT_SEASON.number}`} />
              <p className="launch-date">
                SOTW · <strong>{NEXT_SEASON.sotwLabel}</strong>
              </p>
            </>
          )}
          <div className="cta-row">

          </div>
        </div>
      </main>

      {/* ── Announcements ── */}
      <section className="section" id="announcements">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Latest News</div>
              <div className="section-title">Announcements</div>
            </div>
            <Link className="view-all" to="/news">
              View All &rarr;
            </Link>
          </div>
          <div className="announce-grid">
            {(news.data ?? []).slice(0, 3).map((post, i) => (
              <Link className={`announce-card${i === 0 ? ' featured' : ''}`} to={`/news/${post.slug}`} key={post.slug}>
                <div className="announce-meta">
                  <span className={`announce-tag tag-${post.tag.toLowerCase()}`}>{post.tag}</span>
                  <span className="announce-date">{formatDate(post.date)}</span>
                </div>
                <div className="announce-title">{post.title}</div>
                <div className="announce-body">{post.excerpt}</div>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ── Team Top / Voters ── */}
      <section className="block" id="leaderboard">
        <Reveal className="section-inner">
          <div className="two-col">
            <div>
              <div className="section-head">
                <div>
                  <div className="section-eyebrow">Team Top 10</div>
                  <div className="section-title">Leaderboard</div>
                </div>
              </div>
              <div className="panel panel--team-top">
                {boards.loading && <BoardSkeleton rows={10} />}
                {boards.error && <BoardError />}
                {boards.data && <TeamBoard teams={boards.data.teams.slice(0, 10)} />}
              </div>
            </div>
            <div>
              <div className="section-head">
                <div>
                  <div className="section-eyebrow">This Month</div>
                  <div className="section-title">Top 10 Voters</div>
                </div>
                <Link className="view-all" to="/vote">
                  Vote Now &rarr;
                </Link>
              </div>
              <div className="panel">
                {boards.loading && <BoardSkeleton rows={10} />}
                {boards.error && <BoardError />}
                {boards.data && <VoteBoard votes={boards.data.votes} />}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── Kills / Streaks ── */}
      <section className="block" id="kills">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Season {NEXT_SEASON.number} Combat</div>
              <div className="section-title">Top Kills &amp; Killstreaks</div>
            </div>
            <Link className="view-all" to="/leaderboards">
              Full Boards &rarr;
            </Link>
          </div>
          <div className="boards-two">
            <div className="panel">
              <div className="panel-head">
                <h3>Top 10 Kills</h3>
              </div>
              {boards.loading && <BoardSkeleton rows={10} />}
              {boards.error && <BoardError />}
              {boards.data && <StatBoard rows={boards.data.kills} unit="Kills" />}
            </div>
            <div className="panel">
              <div className="panel-head">
                <h3>Top 10 Killstreaks</h3>
              </div>
              {boards.loading && <BoardSkeleton rows={10} />}
              {boards.error && <BoardError />}
              {boards.data && <StatBoard rows={boards.data.killstreaks} unit="Best Streak" />}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── Prize lure → full breakdown on /map ── */}
      <section className="block" id="prizes">
        <Reveal className="section-inner">
          <div className="prize-lure">
            <div className="prize-lure-copy">
              <div className="section-eyebrow">Season {NEXT_SEASON.number}</div>
              <div className="prize-lure-pool">${WEEKLY_CASH}</div>
              <p className="prize-lure-lead">
                Cash to first place every Monday on the Prize map. OP stays online between seasons and pays store credit
                so grind can catch buy.
              </p>
            </div>
            <ul className="prize-lure-hooks">
              {WEEKLY_PRIZES.podium.map((p) => (
                <li key={p.place}>
                  <span className="prize-lure-k">
                    {p.place === 1 ? 'First place' : p.place === 2 ? 'Second place' : 'Third place'}
                  </span>
                  <strong>
                    ${p.amount} {p.kind === 'cash' ? 'cash' : 'credit'}
                  </strong>
                </li>
              ))}
              <li>
                <span className="prize-lure-k">Season totals</span>
                <strong>
                  ${formatNumber(seasonCash)} cash · ${formatNumber(SEASON_CREDIT)} credit
                </strong>
              </li>
            </ul>
            <Link className="btn btn-gold prize-lure-cta" to="/payouts">
              Full payouts &amp; realms
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ── Realms ── */}
      <section className="block" id="realms">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Realms</div>
              <div className="section-title">Teams &amp; OP</div>
              <p className="section-sub">
                Prize map for IRL cash. OP stays online between seasons and pays store credit so grind can catch buy.
              </p>
            </div>
            <Link className="view-all" to="/payouts">
              Payouts &rarr;
            </Link>
          </div>
          <div className="realms-grid">
            {REALMS.map((realm) => (
              <div className="realm-card" key={realm.name}>
                <div className="realm-tagline">{realm.tagline}</div>
                <div className="realm-name">{realm.name}</div>
                <p className="realm-desc">{realm.description}</p>
                <div className="realm-facts">
                  {realm.facts.map((f) => (
                    <span className="chip" key={f}>
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="cta-row" style={{ marginTop: 'clamp(1.75rem, 4vw, 2.5rem)', opacity: 1, animation: 'none' }}>
            <IpBox />
            <a className="btn btn-gold" href={DISCORD_URL} target="_blank" rel="noreferrer">
              Join The Discord
            </a>
          </div>
        </Reveal>
      </section>
    </>
  )
}
