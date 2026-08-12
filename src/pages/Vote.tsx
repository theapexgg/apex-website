import { useEffect, useState } from 'react'
import { BoardError, BoardSkeleton, DataBadge, VoteBoard } from '../components/Boards'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { SERVER_IP, VOTE_PARTY_GOAL, VOTE_REWARDS, VOTE_SITES } from '../config'
import { getLeaderboards, getVoteParty } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import type { VoteParty } from '../types'

const VOTE_PARTY_POLL_MS = 10_000

function useVoteParty() {
  const [data, setData] = useState<VoteParty | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = () => {
      getVoteParty()
        .then((next) => {
          if (!cancelled) setData(next)
        })
        .catch(() => {
          /* keep last good reading */
        })
    }
    load()
    const id = window.setInterval(load, VOTE_PARTY_POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [])

  return data
}

const STEPS = [
  {
    title: 'Vote',
    body: (
      <>
        Use your <b>exact in-game name</b> on every site. Each listing allows one vote every 24 hours.
      </>
    ),
  },
  {
    title: 'Claim',
    body: (
      <>
        Keys land <b>instantly</b> while you are online on <b>{SERVER_IP}</b>. Offline votes queue until you log in.
      </>
    ),
  },
  {
    title: 'Party',
    body: (
      <>
        Every vote fills the network-wide <b>vote party</b> ({VOTE_PARTY_GOAL} votes). When it pops, everyone
        online gets a bonus key.
      </>
    ),
  },
  {
    title: 'Cash out',
    body: (
      <>
        Monthly totals rank the board. <b>Top 3 win store credit</b>, paid at the start of the next month.
      </>
    ),
  },
]

export default function Vote() {
  usePageMeta(
    'Vote | APEX Network',
    'Vote daily for THE APEX, earn keys in-game and climb the monthly voter board for store credit.',
  )

  const boards = useAsync(getLeaderboards, 'vote-boards')
  const party = useVoteParty()
  const creditPool = VOTE_REWARDS.reduce((sum, r) => sum + r.credit, 0)
  const partyCount = party?.count ?? 0
  const partyGoal = party?.goal ?? VOTE_PARTY_GOAL
  const partyPct = Math.round(((party?.progress ?? 0) * 100))
  const partyLeft = party?.remaining ?? partyGoal

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Support The Server</div>
        <h1>Vote &amp; Earn</h1>
        <p className="page-sub">
          {VOTE_SITES.length} listings, one vote each per day. Every click drops a vote key in-game and counts toward
          the monthly board — totals reset on the 1st.
        </p>
        <ul className="vote-hooks">
          <li>
            <span>Each site</span>
            <strong>1 vote key</strong>
          </li>
          <li>
            <span>Monthly top 3</span>
            <strong>${creditPool} credit</strong>
          </li>
        </ul>
        <div className="vote-party" aria-live="polite">
          <div className="vote-party-copy">
            <div className="vote-party-kicker">Network vote party</div>
            <div className="vote-party-value">
              {partyCount}
              <span> / {partyGoal}</span>
            </div>
            <p className="vote-party-note">
              {partyLeft === 0
                ? 'Goal reached — bonus keys dropping in-game.'
                : `${partyLeft} vote${partyLeft === 1 ? '' : 's'} until everyone online gets a bonus key.`}
            </p>
          </div>
          <div
            className="vote-party-meter"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={partyGoal}
            aria-valuenow={partyCount}
            aria-label="Vote party progress"
          >
            <span style={{ width: `${partyPct}%` }} />
          </div>
        </div>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="vote-layout">
            <div>
              <div className="section-head">
                <div>
                  <div className="section-eyebrow">Daily</div>
                  <div className="section-title">Vote Sites</div>
                </div>
                <p className="vote-sites-hint">Opens in a new tab · same name as in-game</p>
              </div>
              <div className="vote-sites">
                {VOTE_SITES.map((site, i) =>
                  site.url ? (
                    <a
                      className="vote-site"
                      href={site.url}
                      target="_blank"
                      rel="noreferrer"
                      key={site.name}
                      aria-label={`Vote on ${site.name} (opens in a new tab)`}
                    >
                      <span className="vs-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="vs-copy">
                        <span className="vs-name">{site.name}</span>
                        <span className="vs-hint">External listing</span>
                      </span>
                      <span className="vs-cta">
                        Vote <span aria-hidden="true">↗</span>
                      </span>
                    </a>
                  ) : (
                    <div className="vote-site is-soon" key={site.name}>
                      <span className="vs-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="vs-copy">
                        <span className="vs-name">{site.name}</span>
                        <span className="vs-hint">Listing not live yet</span>
                      </span>
                      <span className="vs-soon">Soon</span>
                    </div>
                  ),
                )}
              </div>
            </div>

            <div>
              <div className="section-head">
                <div>
                  <div className="section-eyebrow">This Month</div>
                  <div className="section-title">Top 10 Voters</div>
                </div>
                <DataBadge />
              </div>
              <div className="panel">
                {boards.loading && <BoardSkeleton rows={10} />}
                {boards.error && <BoardError />}
                {boards.data && <VoteBoard votes={boards.data.votes} />}
              </div>
              <div className="vote-payouts">
                {VOTE_REWARDS.map((r) => (
                  <div className={`vote-payout${r.rank === 1 ? ' is-first' : ''}`} key={r.rank}>
                    <span className="vote-payout-rank">#{r.rank}</span>
                    <span className="vote-payout-value">${r.credit}</span>
                    <span className="vote-payout-note">Store credit</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel vote-guide">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">How It Works</div>
                <div className="section-title">Claiming Rewards</div>
              </div>
            </div>
            <ol className="vote-steps">
              {STEPS.map((step, i) => (
                <li className="vote-step" key={step.title}>
                  <span className="vote-step-n">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <div className="vote-step-title">{step.title}</div>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </section>
    </>
  )
}
