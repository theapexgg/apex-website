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
      <div className="page-hero">
        <div className="section-eyebrow">Stats Lookup</div>
        <h1>Players</h1>
        <p className="page-sub">
          Search any player by name for their full Season {SEASON.number} profile — kills, KDR, best streak, team, and
          leaderboard positions.
        </p>
        <PlayerSearch variant="hero" placeholder="Search player name…" autoFocus />
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Trending</div>
              <div className="section-title">Most Kills This Season</div>
            </div>
            <DataBadge />
          </div>
          <div className="panel" style={{ maxWidth: 760 }}>
            {boards.loading && <BoardSkeleton rows={10} />}
            {boards.error && <BoardError />}
            {boards.data && <StatBoard rows={boards.data.kills} unit="Kills" />}
          </div>
        </Reveal>
      </section>
    </>
  )
}
