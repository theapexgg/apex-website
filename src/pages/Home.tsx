import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BoardError, BoardSkeleton, StatBoard, TeamBoard, VoteBoard } from '../components/Boards'
import { IpBox } from '../components/CopyIp'
import { LaunchLine } from '../components/Countdown'
import { Reveal } from '../components/Reveal'
import { DEFAULT_PAGE_DESCRIPTION, usePageMeta } from '../components/Seo'
import {
  DISCORD_URL,
  isSeasonLive,
  NEXT_SEASON,
  PRIZES,
  REALMS,
  SEASON,
  WEEKLY_PRIZES,
} from '../config'
import { getLeaderboards, getNews } from '../lib/api'
import { formatDate, formatNumber } from '../lib/format'
import { useAsync } from '../lib/useAsync'

export default function Home() {
  usePageMeta('APEX Network', DEFAULT_PAGE_DESCRIPTION)

  const boards = useAsync(getLeaderboards, 'home-boards')
  const news = useAsync(getNews, 'home-news')

  // Flips the hero from countdown to "live" the second SOTW hits, without a reload.
  const [live, setLive] = useState(isSeasonLive)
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

  const topPrize = PRIZES[0]
  const weeklyPurse = WEEKLY_PRIZES.perWeek.first + WEEKLY_PRIZES.perWeek.second

  return (
    <>
      {/* ── Hero (compact — countdown, IP, Discord; announcements sit right below) ── */}
      <main className="hero hero--compact">
        <div className="hero-stage">
          {live ? (
            <>
              <p className="launch-kicker">Season {NEXT_SEASON.number}</p>
              <h1 className="launch-live-title">
                <span className="dot" aria-hidden="true" />
                Live Now
              </h1>
              <p className="launch-date">The map is open — join and claim your points</p>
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
              <div className="prize-lure-pool">${formatNumber(SEASON.prizePool)}</div>
              <p className="prize-lure-lead">$1,200 to teams via Team Top and weekly sprints.</p>
            </div>
            <ul className="prize-lure-hooks">
              <li>
                <span className="prize-lure-k">Team Top #1</span>
                <strong>
                  ${topPrize.cash} + ${topPrize.credit}
                </strong>
              </li>
              <li>
                <span className="prize-lure-k">Every Monday</span>
                <strong>${weeklyPurse} sprint purse</strong>
              </li>
              <li>
                <span className="prize-lure-k">Map window</span>
                <strong>
                  {NEXT_SEASON.sotwShort} → {NEXT_SEASON.eotwShort}
                </strong>
              </li>
            </ul>
            <Link className="btn btn-gold prize-lure-cta" to="/map#payouts">
              Full payouts &amp; milestones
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
              <div className="section-title">Teams &amp; Clash</div>
              <p className="section-sub">
                Competitive Teams is the prize map. KitPvP is Clash — warm up without touching Team Top.
              </p>
            </div>
            <Link className="view-all" to="/map">
              Map Details &rarr;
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
