import { Link } from 'react-router-dom'
import { BoardError, BoardSkeleton, DataBadge, StatBoard } from '../components/Boards'
import { PlayerSearch } from '../components/PlayerSearch'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { SEASON } from '../config'
import { getLeaderboards } from '../lib/api'
import { useAsync } from '../lib/useAsync'

export default function Players() {
  usePageMeta('Players | APEX Network', 'Look up any player on THE APEX — combat stats, team, ranks, and votes.')

  const boards = useAsync(getLeaderboards, 'players-boards')

  return (
    <>
      <div className="page-hero page-hero--players">
        <div className="section-eyebrow">Stats Lookup</div>
        <h1>Players</h1>
        <p className="page-sub">
          Search any name for their Season {SEASON.number} profile — kills, KDR, best streak, team, and leaderboard
          positions.
        </p>

        <div className="players-lookup">
          <PlayerSearch variant="hero" placeholder="Search player name…" autoFocus />
          <p className="players-lookup-hint">Type a name and press Enter. Results update as you type.</p>
        </div>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="players-cta">
            <div>
              <div className="players-cta-label">Full rankings</div>
              <p className="players-cta-copy">Team Top, combat, events, bounties, and monthly voters live on the boards.</p>
            </div>
            <div className="players-cta-actions">
              <Link className="btn btn-gold" to="/leaderboards">
                Open Leaderboards
              </Link>
              <Link className="btn btn-ghost" to="/vote">
                Vote Sites
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Season {SEASON.number} Combat</div>
              <div className="section-title">Top Kills &amp; Streaks</div>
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
    </>
  )
}
