import { Link } from 'react-router-dom'
import { IpBox } from '../components/CopyIp'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import {
  DISCORD_URL,
  NEXT_SEASON,
  OP_TOP_TEAM,
  SEASON,
  SEASON_CREDIT,
  STORE_URL,
  WEEKLY_CASH,
  WEEKLY_PRIZES,
} from '../config'
import { formatNumber } from '../lib/format'

const PLACE_LABEL = ['1st', '2nd', '3rd']

const seasonCash = WEEKLY_CASH * WEEKLY_PRIZES.weeks

export default function Payouts() {
  usePageMeta(
    'Payouts | APEX Network',
    `Two tracks: $${WEEKLY_CASH}/week cash on the Prize map, and store credit on the always-on OP realm.`,
  )

  return (
    <>
      <div className="page-hero map-hero">
        <div className="section-eyebrow">How you get paid</div>
        <h1>Payouts</h1>
        <p className="page-sub map-hero-sub">
          Two realms. Prize map pays real money on a four-week grind. OP stays online forever and pays store credit —
          so new clans can grind into store power and compete with teams who buy.
        </p>
        <div className="map-hero-cta">
          <IpBox />
          <a className="btn btn-gold" href={DISCORD_URL} target="_blank" rel="noreferrer">
            Discord
          </a>
        </div>
      </div>

      <section className="block" id="tracks">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Realms</div>
              <div className="section-title">Pick your track</div>
              <p className="section-sub">
                One network, two ladders. At least one realm is always live.
              </p>
            </div>
          </div>

          <div className="payout-tracks">
            <article className="payout-track is-prize">
              <div className="payout-track-tag">Track 1</div>
              <h2 className="payout-track-title">Prize Map</h2>
              <p className="payout-track-lead">
                Competitive Teams. Timed ~{SEASON.mapWeeks}-week map. IRL cash to first place every Monday — real stakes
                for the grind.
              </p>
              <ul className="payout-track-facts">
                <li>{SEASON.mapWeeks}-week seasons</li>
                <li>{SEASON.teamSize}-man teams</li>
                <li>${WEEKLY_CASH} cash to #1 weekly</li>
                <li>Store credit for #2 &amp; #3</li>
              </ul>
            </article>

            <article className="payout-track is-op">
              <div className="payout-track-tag">Track 2</div>
              <h2 className="payout-track-title">OP Realm</h2>
              <p className="payout-track-lead">
                Fun OP KitPvP that stays up when the prize map ends. Top Team pays{' '}
                <strong>store credit only</strong> — generous, but never IRL cash.
              </p>
              <ul className="payout-track-facts">
                <li>Always online</li>
                <li>OP loadouts</li>
                <li>{OP_TOP_TEAM.cadence}</li>
                <li>{OP_TOP_TEAM.payout} — no IRL cash</li>
              </ul>
            </article>
          </div>
        </Reveal>
      </section>

      <section className="block" id="prize">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Prize Map · Season {NEXT_SEASON.number}</div>
              <div className="section-title">Every Monday</div>
              <p className="section-sub">
                Sprint points reset Monday at 00:00 CEST. Top three on the prize map get paid each week — no waiting
                until the map closes.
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
              <span className="map-total-value">${formatNumber(seasonCash)}</span>
              <span className="map-total-label">Cash across {WEEKLY_PRIZES.weeks} weeks</span>
            </div>
            <div className="map-total">
              <span className="map-total-value">${formatNumber(SEASON_CREDIT)}</span>
              <span className="map-total-label">Store credit on Prize (#2–#3)</span>
            </div>
            <div className="map-total">
              <span className="map-total-value">{SEASON.teamSize}-man</span>
              <span className="map-total-label">Maximum roster size</span>
            </div>
          </div>

          <p className="map-after">
            After the last Monday payout the prize map winds down and resets for the next season. OP stays online the
            whole time — jump there between maps.
          </p>

          <div className="payout-links">
            <Link className="btn btn-outline" to="/map">
              Sprint schedule &amp; map
            </Link>
          </div>
        </Reveal>
      </section>

      <section className="block" id="op">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">OP Realm</div>
              <div className="section-title">Store credit grind</div>
              <p className="section-sub">{OP_TOP_TEAM.blurb}</p>
            </div>
          </div>

          <div className="payout-op-grid">
            <div className="payout-op-card">
              <div className="payout-op-label">What you earn</div>
              <div className="payout-op-value">Store credit</div>
              <p>Paid from OP Top Team. Spend it on the store — ranks, keys, cosmetics, boosters.</p>
            </div>
            <div className="payout-op-card">
              <div className="payout-op-label">What you do not earn</div>
              <div className="payout-op-value">IRL cash</div>
              <p>Only the Prize map pays real money. OP is the generous feeder — never a second cash ladder.</p>
            </div>
            <div className="payout-op-card">
              <div className="payout-op-label">Why it exists</div>
              <div className="payout-op-value">A path in</div>
              <p>
                New or broke clans grind OP for a few weeks, buy store power, then fight on Prize against teams who paid
                cash.
              </p>
            </div>
          </div>

          <div className="payout-links">
            <a className="btn btn-gold" href={STORE_URL} target="_blank" rel="noreferrer">
              Open store
            </a>
            <Link className="btn btn-outline" to="/leaderboards">
              Leaderboards
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  )
}
