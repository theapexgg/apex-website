import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import {
  MAP_FACTS,
  NEXT_SEASON,
  PRIZES,
  REALMS,
  SEASON,
  SPRINT_SCHEDULE,
  WEEKLY_PRIZES,
} from '../config'
import { formatNumber } from '../lib/format'

const EVENTS = [
  {
    title: 'KoTH — 4 Daily',
    body: 'Four timed hills every day. Cap uncontested for team points plus a loot crate to the player who locks it. Times post in-game and on Discord.',
  },
  {
    title: 'Outposts — 4 Corners',
    body: 'Permanent map corners. Hold for a passive point trickle and a map buff. Flips through contested control — not a one-tap capture.',
  },
  {
    title: 'Weekly Sprints',
    body: `Separate race from Team Top. Points reset Monday 00:00 CEST. #1 / #2 take $${WEEKLY_PRIZES.perWeek.first} / $${WEEKLY_PRIZES.perWeek.second} that week — four crowns across the map.`,
  },
  {
    title: 'Bounty Targets',
    body: 'Hot streaks get marked. Kill a target for bonus team points and Target Kills credit. Survive as the mark and you get paid too.',
  },
]

export default function MapInfo() {
  usePageMeta(
    'Map Info | APEX Network',
    `Season ${NEXT_SEASON.number} Campaign — ${SEASON.mapWeeks}-week map, ${SEASON.teamSize}-man teams, $${formatNumber(SEASON.prizePool)} prize pool.`,
  )

  const weeklyTotal = WEEKLY_PRIZES.weeks * (WEEKLY_PRIZES.perWeek.first + WEEKLY_PRIZES.perWeek.second)
  const finalCash = PRIZES.reduce((s, p) => s + p.cash, 0)
  const finalCredit = PRIZES.reduce((s, p) => s + p.credit, 0)

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Season {NEXT_SEASON.number} · Campaign</div>
        <h1>Map Information</h1>
        <p className="page-sub">
          {SEASON.mapWeeks} weeks. {SEASON.teamSize}-man teams. {SEASON.region}-hosted. Kills are worth 4 team
          points; KoTHs and outposts decide who keeps the lead. SOTW {NEXT_SEASON.sotwLabel}. Cashout{' '}
          {NEXT_SEASON.eotwLabel}.
        </p>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Campaign Ruleset</div>
              <div className="section-title">Map Facts</div>
            </div>
          </div>
          <div className="info-grid">
            {MAP_FACTS.map((f) => (
              <div className="info-card" key={f.label}>
                <div className="info-label">{f.label}</div>
                <div className="info-value">{f.value}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">The Network</div>
              <div className="section-title">Campaign &amp; Gauntlet</div>
              <p className="section-sub">
                Campaign is the prize map. Gauntlet is pure arena practice — separate stats, no Team Top risk.
              </p>
            </div>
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
        </Reveal>
      </section>

      <section className="block">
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
                <li className={`sprint-node${s.final ? ' sprint-node--final' : ''}`} key={s.week}>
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
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Objectives</div>
              <div className="section-title">How Points Move</div>
            </div>
          </div>
          <div className="event-grid">
            {EVENTS.map((e) => (
              <div className="event-card" key={e.title}>
                <h3>{e.title}</h3>
                <p>{e.body}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>
    </>
  )
}
