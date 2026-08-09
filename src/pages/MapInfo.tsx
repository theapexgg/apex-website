import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { MAP_FACTS, NEXT_SEASON, SEASON, SPRINT_SCHEDULE, WEEKLY_PRIZES } from '../config'

const sprintDates = SPRINT_SCHEDULE.map((s) => `${s.weekday.slice(0, 3)} ${s.date}`).join(' · ')

const EVENTS = [
  {
    title: 'KoTH — 4 Daily',
    body: 'King of the Hill runs four times a day at fixed times (announced in-game and on Discord). Holding the hill uncontested earns your team a capture — each capture pays team points and a loot crate for the capping player.',
  },
  {
    title: 'Outposts — 4 Total',
    body: 'Four permanent outposts sit on the map corners. Controlling an outpost gives your team a passive point trickle and a map-wide buff while held. Outposts flip through contested control, not one-time captures.',
  },
  {
    title: 'Weekly Sprints',
    body: `Sprint points reset every Monday 00:00 CEST. Top two teams take $${WEEKLY_PRIZES.perWeek.first} / $${WEEKLY_PRIZES.perWeek.second} — payouts ${sprintDates}. Sprint standings never touch Team Top; every week is its own race.`,
  },
  {
    title: 'Bounty Targets',
    body: 'High-streak players get marked as targets. Eliminating a target pays bonus points and counts on your Target Kills stat. Being the target and surviving pays too — risk both ways.',
  },
]

export default function MapInfo() {
  usePageMeta(
    'Map Info | APEX Network',
    `Season ${NEXT_SEASON.number} map — duration, region, ruleset, KoTH schedule, outposts, and event details.`,
  )

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Season {NEXT_SEASON.number}</div>
        <h1>Map Information</h1>
        <p className="page-sub">
          A {SEASON.mapWeeks}-week competitive map for {SEASON.teamSize}-man teams, hosted in {SEASON.region}.
          Every kill is worth 4 team points; objectives multiply them. SOTW: {NEXT_SEASON.sotwLabel}.
        </p>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Ruleset</div>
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
              <div className="section-eyebrow">Objectives</div>
              <div className="section-title">Events &amp; Map Control</div>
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
