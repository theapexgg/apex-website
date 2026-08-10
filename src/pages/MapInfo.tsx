import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BoardError, BoardSkeleton, TeamBoard } from '../components/Boards'
import { IpBox } from '../components/CopyIp'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import {
  DISCORD_URL,
  isSeasonLive,
  MAP_FACTS,
  NEXT_SEASON,
  PRIZES,
  REALMS,
  SEASON,
  SPRINT_SCHEDULE,
  WEEKLY_PRIZES,
} from '../config'
import { getLeaderboards, getNews } from '../lib/api'
import { formatNumber } from '../lib/format'
import { useAsync } from '../lib/useAsync'

type MilestoneId = 'sotw' | `week-${number}` | 'team-top'

const SCORE = [
  { label: 'Kill', value: '+4 pts' },
  { label: 'KoTH', value: '4 / day' },
  { label: 'Outposts', value: '4 corners' },
  { label: 'Bounties', value: 'Bonus pts' },
  { label: 'Sprint reset', value: 'Mon 00:00' },
]

const JOIN = [
  { step: '01', title: 'Connect', detail: 'Copy the IP and hop on.' },
  { step: '02', title: 'Origin', detail: 'Join the prize map — not Clash.' },
  { step: '03', title: 'Team up', detail: '/team create · or grab a roster in Discord.' },
]

function activeMilestoneId(): MilestoneId {
  const now = Date.now()
  if (now < NEXT_SEASON.sotw.getTime()) return 'sotw'
  for (const s of SPRINT_SCHEDULE) {
    const pay = new Date(`${s.payoutIso}T00:00:00+02:00`).getTime()
    if (now < pay) return `week-${s.week}`
  }
  return 'team-top'
}

export default function MapInfo() {
  usePageMeta(
    'Map Info | APEX Network',
    `Season ${NEXT_SEASON.number} Origin — ${SEASON.mapWeeks}-week map, ${SEASON.teamSize}-man teams, $${formatNumber(SEASON.prizePool)} prize pool.`,
  )

  const live = isSeasonLive()
  const boards = useAsync(getLeaderboards, 'map-boards')
  const news = useAsync(getNews, 'map-news')

  const [realm, setRealm] = useState(0)
  const [milestone, setMilestone] = useState<MilestoneId>(activeMilestoneId)

  const weeklyTotal = WEEKLY_PRIZES.weeks * (WEEKLY_PRIZES.perWeek.first + WEEKLY_PRIZES.perWeek.second)
  const endTotal = PRIZES.reduce((s, p) => s + p.cash + p.credit, 0)
  const activeRealm = REALMS[realm] ?? REALMS[0]
  const top5 = boards.data?.teams.slice(0, 5) ?? []
  const changelog = useMemo(() => (news.data ?? []).slice(0, 3), [news.data])

  const milestoneDetail = (() => {
    if (milestone === 'sotw') {
      return {
        title: 'Start of the World',
        meta: `${NEXT_SEASON.sotwLabel}`,
        lines: ['Map opens. Points start counting.', 'Soft sprint week → first crown Aug 31.'],
      }
    }
    if (milestone === 'team-top') {
      return {
        title: 'Team Top Cashout',
        meta: NEXT_SEASON.eotwLabel,
        lines: PRIZES.map((p, i) => `#${i + 1}  $${p.cash} + $${p.credit} credit`),
      }
    }
    const week = Number(milestone.replace('week-', ''))
    const sprint = SPRINT_SCHEDULE.find((s) => s.week === week)
    if (!sprint) return null
    return {
      title: sprint.final ? `Week ${week} · Finale` : `Week ${week} Sprint`,
      meta: `${sprint.weekday} ${sprint.date} · race ${sprint.range}`,
      lines: [
        `#1  $${WEEKLY_PRIZES.perWeek.first}`,
        `#2  $${WEEKLY_PRIZES.perWeek.second}`,
        ...(sprint.final ? [`+ Team Top cashout ($${formatNumber(endTotal)})`] : []),
      ],
    }
  })()

  return (
    <>
      <div className="page-hero map-hero">
        <div className="section-eyebrow">Season {NEXT_SEASON.number} · Origin</div>
        <h1>The Map</h1>
        <p className="page-sub map-hero-sub">
          {SEASON.mapWeeks} weeks · {SEASON.teamSize}-man · ${formatNumber(SEASON.prizePool)} · {NEXT_SEASON.sotwShort} →{' '}
          {NEXT_SEASON.eotwShort}
        </p>
        <div className="map-hero-facts" aria-label="Map facts">
          {MAP_FACTS.map((f) => (
            <div className="map-fact" key={f.label}>
              <span className="map-fact-val">{f.value}</span>
              <span className="map-fact-lbl">{f.label}</span>
            </div>
          ))}
        </div>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="map-join">
            <div className="map-join-copy">
              <div className="section-eyebrow">Get In</div>
              <div className="section-title">How to join</div>
            </div>
            <ol className="map-join-steps">
              {JOIN.map((j) => (
                <li className="map-join-step" key={j.step}>
                  <span className="map-join-n">{j.step}</span>
                  <div>
                    <div className="map-join-title">{j.title}</div>
                    <div className="map-join-detail">{j.detail}</div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="map-join-cta">
              <IpBox />
              <a className="btn btn-gold" href={DISCORD_URL} target="_blank" rel="noreferrer">
                Discord
              </a>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner map-split">
          <div className="map-panel">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Realms</div>
                <div className="section-title">Origin / Clash</div>
              </div>
            </div>
            <div className="map-realm-tabs" role="tablist" aria-label="Realms">
              {REALMS.map((r, i) => (
                <button
                  key={r.name}
                  type="button"
                  role="tab"
                  aria-selected={realm === i}
                  className={`map-realm-tab${realm === i ? ' is-active' : ''}`}
                  onClick={() => setRealm(i)}
                >
                  {r.name}
                </button>
              ))}
            </div>
            <div className="map-realm-body" role="tabpanel">
              <div className="map-realm-tag">{activeRealm.tagline}</div>
              <p className="map-realm-desc">{activeRealm.description}</p>
              <div className="realm-facts">
                {activeRealm.facts.map((f) => (
                  <span className="chip" key={f}>
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="map-panel">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Scoring</div>
                <div className="section-title">How points work</div>
              </div>
            </div>
            <ul className="map-score">
              {SCORE.map((s) => (
                <li key={s.label}>
                  <span>{s.label}</span>
                  <strong>{s.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      <section className="block" id="payouts">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Payouts</div>
              <div className="section-title">${formatNumber(SEASON.prizePool)} on the line</div>
            </div>
            <div className="map-purse-pills" aria-label="Pool split">
              <span className="map-purse-pill">
                Team Top <em>${formatNumber(endTotal)}</em>
              </span>
              <span className="map-purse-pill">
                Sprints <em>${formatNumber(weeklyTotal)}</em>
              </span>
            </div>
          </div>

          <div className="map-miles">
            <div className="map-miles-track" role="tablist" aria-label="Payout milestones">
              <button
                type="button"
                role="tab"
                aria-selected={milestone === 'sotw'}
                className={`map-mile${milestone === 'sotw' ? ' is-active' : ''}`}
                onClick={() => setMilestone('sotw')}
              >
                <span className="map-mile-k">SOTW</span>
                <span className="map-mile-v">{NEXT_SEASON.sotwShort}</span>
              </button>
              {SPRINT_SCHEDULE.map((s) => {
                const id: MilestoneId = `week-${s.week}`
                return (
                  <button
                    key={s.week}
                    type="button"
                    role="tab"
                    aria-selected={milestone === id}
                    className={`map-mile${milestone === id ? ' is-active' : ''}${s.final ? ' is-finale' : ''}`}
                    onClick={() => setMilestone(id)}
                  >
                    <span className="map-mile-k">{s.final ? 'Finale' : `W${s.week}`}</span>
                    <span className="map-mile-v">${WEEKLY_PRIZES.perWeek.first + WEEKLY_PRIZES.perWeek.second}</span>
                  </button>
                )
              })}
              <button
                type="button"
                role="tab"
                aria-selected={milestone === 'team-top'}
                className={`map-mile map-mile--gold${milestone === 'team-top' ? ' is-active' : ''}`}
                onClick={() => setMilestone('team-top')}
              >
                <span className="map-mile-k">Team Top</span>
                <span className="map-mile-v">${formatNumber(endTotal)}</span>
              </button>
            </div>

            {milestoneDetail && (
              <div className="map-mile-detail" role="tabpanel">
                <div>
                  <div className="map-mile-detail-title">{milestoneDetail.title}</div>
                  <div className="map-mile-detail-meta">{milestoneDetail.meta}</div>
                </div>
                <ul className="map-mile-detail-lines">
                  {milestoneDetail.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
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
              {changelog[0] && (
                <p className="map-changelog-latest">
                  Latest: {changelog[0].title}
                </p>
              )}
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
