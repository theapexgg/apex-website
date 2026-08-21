import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BoardError, BoardSkeleton, TeamBoard } from '../components/Boards'
import { IpBox } from '../components/CopyIp'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import {
  DISCORD_URL,
  isSeasonLive,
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
import { useAsync } from '../lib/useAsync'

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

  const live = isSeasonLive()
  const boards = useAsync(getLeaderboards, 'map-boards')
  const news = useAsync(getNews, 'map-news')

  const top5 = boards.data?.teams.slice(0, 5) ?? []
  const changelog = useMemo(() => (news.data ?? []).slice(0, 3), [news.data])

  const nextWeek = useMemo(() => {
    const now = Date.now()
    return SPRINT_SCHEDULE.find((s) => now < payoutTime(s.payoutIso))?.week ?? null
  }, [])

  return (
    <>
      <div className="page-hero map-hero">
        <div className="section-eyebrow">Season {NEXT_SEASON.number} · Teams</div>
        <h1>The Map</h1>
        <p className="page-sub map-hero-sub">
          Four sprint weeks on the Prize map. Top three paid every Monday — ${WEEKLY_CASH} cash to first, store credit
          to second and third. OP stays online when this map resets.
        </p>
        <div className="map-hero-cta">
          <IpBox />
          <a className="btn btn-gold" href={DISCORD_URL} target="_blank" rel="noreferrer">
            Discord
          </a>
        </div>
      </div>

      <section className="block" id="payouts">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Payouts</div>
              <div className="section-title">Every Monday</div>
              <p className="section-sub">
                Sprint points reset Monday at 00:00 CEST. Whoever leads when the week closes gets paid — no season-long
                waiting. Full realm split (Prize vs OP) lives on{' '}
                <Link to="/payouts">/payouts</Link>.
              </p>
            </div>
          </div>

          <div className="map-podium">
            {WEEKLY_PRIZES.podium.map((p, i) => (
              <div className={`map-prize${p.place === 1 ? ' is-first' : ''}`} key={p.place}>
                <div className="map-prize-place">{PLACE_LABEL[i]} place</div>
                <div className="map-prize-amount">${p.amount}</div>
                <div className="map-prize-kind">{p.kind === 'cash' ? 'Cash (USD)' : 'Store credit'}</div>
              </div>
            ))}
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

          <ol className="map-weeks">
            <li className="map-week is-start">
              <div className="map-week-tag">Start</div>
              <div className="map-week-main">
                <div className="map-week-title">Start of the World</div>
                <div className="map-week-range">{NEXT_SEASON.sotwLabel}</div>
              </div>
              <div className="map-week-payout">Map opens</div>
            </li>
            {SPRINT_SCHEDULE.map((s) => (
              <li className={`map-week${nextWeek === s.week ? ' is-next' : ''}`} key={s.week}>
                <div className="map-week-tag">Week {s.week}</div>
                <div className="map-week-main">
                  <div className="map-week-title">Paid {s.weekday} {s.date}</div>
                  <div className="map-week-range">Race window {s.range}</div>
                </div>
                <div className="map-week-payout">
                  ${WEEKLY_CASH} + credit
                  {nextWeek === s.week && <span className="map-week-pill">Next</span>}
                </div>
              </li>
            ))}
          </ol>

          <p className="map-after">
            Week {lastSprint.week} is the last Prize payout. The prize map winds down and resets for the next season —
            OP stays online the whole time. See{' '}
            <Link to="/payouts">payouts</Link> for both tracks.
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

      {live && (
        <section className="block">
          <Reveal className="section-inner">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Live</div>
                <div className="section-title">Top 5 Teams</div>
              </div>
              <Link className="view-all" to="/leaderboards">
                Full boards &rarr;
              </Link>
            </div>
            {boards.loading && <BoardSkeleton rows={5} />}
            {boards.error && <BoardError />}
            {!boards.loading && !boards.error && top5.length > 0 && (
              <TeamBoard teams={top5} spotlight={false} maxValue={top5[0]?.points} />
            )}
            {!boards.loading && !boards.error && top5.length === 0 && (
              <BoardError message="No teams ranked yet" />
            )}
          </Reveal>
        </section>
      )}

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
