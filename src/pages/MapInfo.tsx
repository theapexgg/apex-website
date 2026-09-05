import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { DataBadge, RefreshBadge, nextGlobalRefreshAt } from '../components/Boards'
import { MapRace, formatPayoutClock } from '../components/MapRace'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { SkinImg } from '../components/SkinImg'
import {
  IS_LIVE_DATA,
  NEXT_SEASON,
  REALMS,
  SEASON,
  SEASON_CREDIT,
  SPRINT_SCHEDULE,
  WEEKLY_CASH,
  WEEKLY_PRIZES,
} from '../config'
import { getLeaderboards, getNews } from '../lib/api'
import { formatNumber } from '../lib/format'
import { preferredSkinId } from '../lib/skin'
import { useAsync } from '../lib/useAsync'
import type { TeamRow } from '../types'

const SCORING = [
  { label: 'Kill', value: '+1' },
  { label: 'Death', value: '−5' },
  { label: 'KoTH', value: '6 a day' },
  { label: 'Hardpoint', value: '5 a day' },
  { label: 'Outposts', value: '5 on the map' },
  { label: 'Target', value: '150' },
  { label: 'Bloodbath', value: 'rotates with Target' },
  { label: 'Minigames', value: '200 on win' },
  { label: 'Sprint reset', value: 'Monday 00:00' },
]

const PLACE_LABEL = ['1st', '2nd', '3rd']
const lastSprint = SPRINT_SCHEDULE[SPRINT_SCHEDULE.length - 1]

function payoutTime(iso: string) {
  return new Date(`${iso}T00:00:00+02:00`).getTime()
}

export default function MapInfo() {
  usePageMeta(
    'Map Info | APEX Network',
    `Season ${NEXT_SEASON.number} Teams — $${WEEKLY_CASH} cash to first place every Monday, plus $${formatNumber(SEASON_CREDIT)} store credit across the season.`,
  )

  const [now, setNow] = useState(() => Date.now())
  const [refreshTick, setRefreshTick] = useState(0)
  const boards = useAsync(getLeaderboards, `map-boards-${refreshTick}`)
  const news = useAsync(getNews, 'map-news')

  useEffect(() => {
    let target = nextGlobalRefreshAt()
    const id = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t < target) return
      setRefreshTick((n) => n + 1)
      target = nextGlobalRefreshAt(t)
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const teams = boards.data?.teams ?? []
  const changelog = useMemo(() => (news.data ?? []).slice(0, 3), [news.data])

  const nextSprint = SPRINT_SCHEDULE.find((s) => now < payoutTime(s.payoutIso))
  const nextWeek = nextSprint?.week ?? null
  const payoutLeft = nextSprint ? formatPayoutClock(payoutTime(nextSprint.payoutIso) - now) : null
  const sotwDone = now >= NEXT_SEASON.sotw.getTime()
  const seasonStart = NEXT_SEASON.sotw.getTime()
  const seasonEnd = payoutTime(lastSprint.payoutIso)
  const seasonPct = Math.max(0, Math.min(100, ((now - seasonStart) / Math.max(seasonEnd - seasonStart, 1)) * 100))

  return (
    <>
      <div className="page-hero map-hero">
        <div className="section-eyebrow">
          Season {NEXT_SEASON.number} · {nextWeek != null ? `Week ${nextWeek}` : 'Teams'}
        </div>
        <h1>The Map</h1>
        <p className="page-sub map-hero-sub">
          Four sprint weeks. Top three paid every Monday — ${WEEKLY_CASH} cash to first, store credit to second and
          third. OP stays online when this map resets.
        </p>
      </div>

      <section className="block map-race-block" id="track">
        <Reveal className="section-inner">
          <MapRace
            teams={teams}
            loading={boards.loading}
            error={boards.error}
            week={nextWeek}
            clock={payoutLeft}
            badge={IS_LIVE_DATA ? <RefreshBadge loading={boards.loading} /> : <DataBadge />}
          />
        </Reveal>
      </section>

      <section className="block" id="payouts">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Payouts</div>
              <div className="section-title">Every Monday</div>
              <p className="section-sub">
                Sprint points reset Monday at 00:00 CEST. Whoever leads when the week closes gets paid. Full realm split
                lives on <Link to="/payouts">/payouts</Link>.
              </p>
            </div>
          </div>

          <div className="map-podium">
            {WEEKLY_PRIZES.podium.map((p, i) => {
              const holder: TeamRow | undefined = teams[i]
              const inner = (
                <>
                  <div className="map-prize-place">{PLACE_LABEL[i]} place</div>
                  <div className="map-prize-amount">${p.amount}</div>
                  <div className="map-prize-kind">{p.kind === 'cash' ? 'Cash (USD)' : 'Store credit'}</div>
                  {holder && (
                    <div className="map-prize-holder">
                      {holder.leader ? (
                        <SkinImg
                          className="map-prize-head"
                          id={preferredSkinId(holder.leaderUuid, holder.leader)}
                          kind="face"
                          size={32}
                          alt=""
                          width={28}
                          height={28}
                        />
                      ) : (
                        <span className="map-lane-mono" aria-hidden="true">
                          {holder.tag.slice(0, 2)}
                        </span>
                      )}
                      <span className="map-prize-holder-name">{holder.name}</span>
                    </div>
                  )}
                </>
              )
              const className = `map-prize${p.place === 1 ? ' is-first' : ''}`
              return holder ? (
                <Link className={className} to={`/teams/${encodeURIComponent(holder.tag)}`} key={p.place}>
                  {inner}
                </Link>
              ) : (
                <div className={className} key={p.place}>
                  {inner}
                </div>
              )
            })}
          </div>

          <div className="map-totals">
            <div className="map-total">
              <span className="map-total-value">${formatNumber(WEEKLY_CASH * WEEKLY_PRIZES.weeks)}</span>
              <span className="map-total-label">Cash across {WEEKLY_PRIZES.weeks} weeks</span>
            </div>
            <div className="map-total">
              <span className="map-total-value">${formatNumber(SEASON_CREDIT)}</span>
              <span className="map-total-label">Store credit across the season</span>
            </div>
            <div className="map-total">
              <span className="map-total-value">{SEASON.teamSize}-man</span>
              <span className="map-total-label">Maximum roster size</span>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Schedule</div>
              <div className="section-title">Sprint weeks</div>
            </div>
          </div>

          <ol className="map-sprint" style={{ '--done': `${seasonPct}%` } as CSSProperties}>
            <li className={`map-sprint-node${sotwDone ? ' is-done' : ' is-live'}`}>
              <div className="map-sprint-dot" />
              <div className="map-sprint-tag">Start</div>
              <div className="map-sprint-title">{NEXT_SEASON.sotwShort}</div>
            </li>
            {SPRINT_SCHEDULE.map((s) => {
              const paid = now >= payoutTime(s.payoutIso)
              const current = nextWeek === s.week
              return (
                <li
                  className={`map-sprint-node${paid ? ' is-done' : ''}${current ? ' is-live' : ''}`}
                  key={s.week}
                >
                  <div className="map-sprint-dot" />
                  <div className="map-sprint-tag">Week {s.week}</div>
                  <div className="map-sprint-title">Paid {s.date}</div>
                  {current && <span className="map-week-pill">Now</span>}
                </li>
              )
            })}
          </ol>

          <p className="map-after">
            Week {lastSprint.week} is the last Prize payout. The prize map winds down and resets for the next season —
            OP stays online the whole time. See <Link to="/payouts">payouts</Link> for both tracks.
          </p>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner map-play">
          <div className="map-play-col">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Scoring</div>
                <div className="section-title">How points work</div>
              </div>
            </div>
            <dl className="map-scoring">
              {SCORING.map((s) => (
                <div className="map-scoring-row" key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="map-play-col">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Realms</div>
                <div className="section-title">Where you play</div>
              </div>
            </div>
            <div className="map-realms">
              {REALMS.map((r) => (
                <article className="map-realm" key={r.name}>
                  <div className="map-realm-head">
                    <h3>{r.name}</h3>
                    <span className="map-realm-tag">{r.tagline}</span>
                  </div>
                  <p>{r.description}</p>
                  <div className="realm-facts">
                    {r.facts.map((f) => (
                      <span className="chip" key={f}>
                        {f}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <Link className="map-changelog" to="/news">
            <div>
              <div className="map-changelog-kicker">Changelog</div>
              <div className="map-changelog-title">Patch notes &amp; map updates</div>
              {changelog[0] && <p className="map-changelog-latest">Latest: {changelog[0].title}</p>}
            </div>
            <span className="map-changelog-arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </Reveal>
      </section>
    </>
  )
}
