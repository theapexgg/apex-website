import { BoardError, BoardSkeleton, DataBadge, VoteBoard } from '../components/Boards'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { SERVER_IP, VOTE_REWARDS, VOTE_SITES } from '../config'
import { getLeaderboards } from '../lib/api'
import { useAsync } from '../lib/useAsync'

export default function Vote() {
  usePageMeta(
    'Vote | THE APEX',
    'Vote daily for THE APEX, earn keys in-game and climb the monthly voter board for store credit.',
  )

  const boards = useAsync(getLeaderboards, 'vote-boards')

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Support The Server</div>
        <h1>Vote &amp; Earn</h1>
        <p className="page-sub">
          Every vote gives you a vote key in-game and counts toward the monthly voter leaderboard. The top
          three voters each month win store credit — votes reset on the 1st.
        </p>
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
              </div>
              <div className="vote-sites">
                {VOTE_SITES.map((site, i) =>
                  site.url ? (
                    <a className="vote-site" href={site.url} target="_blank" rel="noreferrer" key={site.name}>
                      <span className="vs-num">{i + 1}</span>
                      <span className="vs-name">{site.name}</span>
                      <span className="btn btn-gold" style={{ padding: '0.5rem 1.2rem', fontSize: '0.7rem' }}>
                        Vote
                      </span>
                    </a>
                  ) : (
                    <div className="vote-site" key={site.name}>
                      <span className="vs-num">{i + 1}</span>
                      <span className="vs-name">{site.name}</span>
                      <span className="vs-soon">Link Coming At Launch</span>
                    </div>
                  ),
                )}
              </div>

              <div className="section-head" style={{ marginTop: '2.5rem' }}>
                <div>
                  <div className="section-eyebrow">How It Works</div>
                  <div className="section-title">Claiming Rewards</div>
                </div>
              </div>
              <div className="steps">
                <div className="step">
                  <p>
                    Vote on each site above with your <b>exact in-game name</b>. Each site allows one vote every
                    24 hours.
                  </p>
                </div>
                <div className="step">
                  <p>
                    Rewards are delivered <b>instantly in-game</b> while you are online on <b>{SERVER_IP}</b>.
                    Offline votes queue and are granted on your next login.
                  </p>
                </div>
                <div className="step">
                  <p>
                    Every vote also fills the server-wide <b>vote party</b> — when it pops, everyone online gets a
                    bonus key.
                  </p>
                </div>
                <div className="step">
                  <p>
                    Monthly totals decide the voter board. <b>Top 3 win store credit</b>, paid at the start of the
                    next month.
                  </p>
                </div>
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
              <div className="stat-grid" style={{ marginTop: '1.25rem', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {VOTE_REWARDS.map((r) => (
                  <div className="stat-card" key={r.rank}>
                    <div className="stat-label">Voter #{r.rank}</div>
                    <div className="stat-value">${r.credit}</div>
                    <div className="stat-note">Store Credit</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
