import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BoardError, BoardSkeleton, DataBadge, StatBoard, TeamBoard, VoteBoard } from '../components/Boards'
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
  SPRINT_SCHEDULE,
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

  const weeklyTotal = WEEKLY_PRIZES.weeks * (WEEKLY_PRIZES.perWeek.first + WEEKLY_PRIZES.perWeek.second)
  const finalCash = PRIZES.reduce((s, p) => s + p.cash, 0)
  const finalCredit = PRIZES.reduce((s, p) => s + p.credit, 0)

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
            <IpBox />
            <a className="btn btn-solid" href={DISCORD_URL} target="_blank" rel="noreferrer">
              Join Discord
            </a>
            <Link className="btn btn-ghost" to="/news">
              Latest News
            </Link>
          </div>
        </div>
      </main>

      {/* ── Announcements ── */}
      <section className="block" id="announcements">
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
                  <div className="section-eyebrow">Team Top 5</div>
                  <div className="section-title">Leaderboard</div>
                </div>
                <DataBadge />
              </div>
              <div className="panel">
                {boards.loading && <BoardSkeleton rows={5} />}
                {boards.error && <BoardError />}
                {boards.data && <TeamBoard teams={boards.data.teams.slice(0, 5)} />}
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
                <DataBadge />
              </div>
              {boards.loading && <BoardSkeleton rows={10} />}
              {boards.error && <BoardError />}
              {boards.data && <StatBoard rows={boards.data.kills} unit="Kills" />}
            </div>
            <div className="panel">
              <div className="panel-head">
                <h3>Top 10 Killstreaks</h3>
                <DataBadge />
              </div>
              {boards.loading && <BoardSkeleton rows={10} />}
              {boards.error && <BoardError />}
              {boards.data && <StatBoard rows={boards.data.killstreaks} unit="Best Streak" />}
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── Prize pool ── */}
      <section className="block" id="prizes">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Season {NEXT_SEASON.number} Payouts</div>
              <div className="section-title">${formatNumber(SEASON.prizePool)} Prize Pool</div>
              <p className="section-sub">Every dollar goes to teams — there are two ways to win it.</p>
            </div>
          </div>
          <div className="prize-split">
            <div className="prize-bucket">
              <div className="bucket-head">
                <div>
                  <div className="bucket-label">End of Map</div>
                  <div className="bucket-desc">
                    Team Top after {SEASON.mapWeeks} weeks — paid {NEXT_SEASON.eotwShort}
                  </div>
                </div>
                <div className="bucket-total">${formatNumber(finalCash + finalCredit)}</div>
              </div>
              {PRIZES.map((p, i) => (
                <div className={`bucket-row r${i + 1}`} key={p.place}>
                  <span className="bucket-rank">#{i + 1}</span>
                  <span className="bucket-place">{['1st', '2nd', '3rd'][i]} Place</span>
                  <span className="bucket-cash">${p.cash}</span>
                  <span className="bucket-credit">+ ${p.credit} credit</span>
                </div>
              ))}
              <div className="bucket-note">Cashout {NEXT_SEASON.eotwLabel}</div>
            </div>
            <div className="prize-bucket">
              <div className="bucket-head">
                <div>
                  <div className="bucket-label">Weekly Sprints</div>
                  <div className="bucket-desc">Most points that week — resets Monday 00:00 CEST</div>
                </div>
                <div className="bucket-total">${formatNumber(weeklyTotal)}</div>
              </div>
              <div className="bucket-row r1">
                <span className="bucket-rank">#1</span>
                <span className="bucket-place">Sprint Winner</span>
                <span className="bucket-cash">${WEEKLY_PRIZES.perWeek.first}</span>
                <span className="bucket-credit">every week</span>
              </div>
              <div className="bucket-row r2">
                <span className="bucket-rank">#2</span>
                <span className="bucket-place">Runner-Up</span>
                <span className="bucket-cash">${WEEKLY_PRIZES.perWeek.second}</span>
                <span className="bucket-credit">every week</span>
              </div>
              <div className="bucket-note">
                ${WEEKLY_PRIZES.perWeek.first + WEEKLY_PRIZES.perWeek.second} every Monday &times;{' '}
                {WEEKLY_PRIZES.weeks} = ${formatNumber(weeklyTotal)}
              </div>
            </div>
          </div>

          <div className="prize-calendar">
            <div className="prize-calendar-head">
              <div>
                <div className="prize-calendar-label">Sprint Payout Calendar</div>
                <div className="prize-calendar-sub">
                  ${WEEKLY_PRIZES.perWeek.first} / ${WEEKLY_PRIZES.perWeek.second} every Monday · Team Top
                  cashout with Week 4
                </div>
              </div>
              <div className="prize-calendar-total">
                <span className="prize-calendar-total-label">Weekly pool</span>
                <span className="prize-calendar-total-value">${formatNumber(weeklyTotal)}</span>
              </div>
            </div>
            <ol className="sprint-timeline">
              <li className="sprint-node sprint-node--sotw">
                <div className="sprint-rail" aria-hidden="true">
                  <span className="sprint-dot" />
                </div>
                <div className="sprint-body">
                  <span className="sprint-week">Start</span>
                  <span className="sprint-date">{NEXT_SEASON.sotwShort}</span>
                  <span className="sprint-meta">Friday · 20:00 CEST</span>
                  <span className="sprint-tag">SOTW</span>
                </div>
              </li>
              {SPRINT_SCHEDULE.map((s) => (
                <li
                  className={`sprint-node${s.final ? ' sprint-node--final' : ''}`}
                  key={s.week}
                >
                  <div className="sprint-rail" aria-hidden="true">
                    <span className="sprint-dot" />
                  </div>
                  <div className="sprint-body">
                    <span className="sprint-week">{s.final ? 'Finale' : `Week ${s.week}`}</span>
                    <span className="sprint-date">{s.date}</span>
                    <span className="sprint-meta">
                      {s.weekday} · race {s.range}
                    </span>
                    <span className="sprint-purse">
                      ${WEEKLY_PRIZES.perWeek.first + WEEKLY_PRIZES.perWeek.second}
                      {s.final ? <em>+ Team Top</em> : null}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <p className="prize-footnote">
            No individual kill payouts — you win by making your <strong>team</strong> win.
          </p>
        </Reveal>
      </section>

      {/* ── Realms ── */}
      <section className="block" id="realms">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">The Network</div>
              <div className="section-title">Two Realms. One Apex.</div>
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
