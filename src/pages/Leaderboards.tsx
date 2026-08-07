import { Link, useSearchParams } from 'react-router-dom'
import { BoardError, BoardSkeleton, DataBadge, StatBoard, TeamBoard, VoteBoard } from '../components/Boards'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { getLeaderboards } from '../lib/api'
import { formatNumber, skinBust3dUrl } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import type { TeamRow } from '../types'

const SIDE_TABS = [
  { key: 'kills', label: 'Kills', unit: 'Kills' },
  { key: 'killstreaks', label: 'Killstreaks', unit: 'Best Streak' },
  { key: 'votes', label: 'Votes', unit: 'Votes' },
] as const

type SideKey = (typeof SIDE_TABS)[number]['key']

function TeamPodium({ teams }: { teams: TeamRow[] }) {
  if (teams.length < 3) return null
  // Visual order: silver left, gold center, bronze right.
  const ordered = [teams[1], teams[0], teams[2]]
  return (
    <div className="podium">
      {ordered.map((t) => (
        <Link className={`podium-card p${t.rank}`} to={`/teams/${encodeURIComponent(t.tag)}`} key={t.tag}>
          <div className="podium-rank">#{t.rank}</div>
          <div className="podium-skin">
            {t.leader ? (
              <img src={skinBust3dUrl(t.leader, 160)} alt={`${t.leader} skin`} loading="lazy" />
            ) : (
              <span className="podium-emblem">{t.tag.slice(0, 2)}</span>
            )}
          </div>
          <div className="podium-name">{t.name}</div>
          <div className="podium-sub">{t.leader ? `Led by ${t.leader}` : `${t.members}/${t.maxMembers} Members`}</div>
          <div className="podium-value">
            {formatNumber(t.points)}
            <span>Points</span>
          </div>
        </Link>
      ))}
    </div>
  )
}

export default function LeaderboardsPage() {
  usePageMeta('Leaderboards | THE APEX', 'Season 3 rankings — Team Top, kills, killstreaks, and monthly votes.')

  const [params, setParams] = useSearchParams()
  const raw = params.get('board') ?? 'kills'
  const side: SideKey = (SIDE_TABS.some((t) => t.key === raw) ? raw : 'kills') as SideKey

  const boards = useAsync(getLeaderboards, 'full-boards')

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Season 3</div>
        <h1>Leaderboards</h1>
        <p className="page-sub">
          Team Top decides the prize pool. Kills and killstreaks are pure bragging rights. Votes pay store
          credit monthly.
        </p>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="boards-layout">
            {/* ── Team Top — always visible ── */}
            <div className="boards-main">
              <div className="section-head">
                <div>
                  <div className="section-eyebrow">$1,200 Prize Pool</div>
                  <div className="section-title">Team Top</div>
                </div>
                <DataBadge />
              </div>
              {boards.loading && (
                <div className="panel">
                  <BoardSkeleton rows={10} />
                </div>
              )}
              {boards.error && (
                <div className="panel">
                  <BoardError />
                </div>
              )}
              {boards.data && (
                <>
                  <TeamPodium teams={boards.data.teams.slice(0, 3)} />
                  <div className="panel">
                    <div className="panel-head">
                      <h3>Full Standings</h3>
                    </div>
                    <TeamBoard
                      teams={boards.data.teams.slice(3)}
                      spotlight={false}
                      maxValue={boards.data.teams[0]?.points}
                    />
                  </div>
                </>
              )}
            </div>

            {/* ── Side boards — kills / streaks / votes ── */}
            <aside className="boards-side">
              <div className="tabs tabs--small" role="tablist" aria-label="Player leaderboard type">
                {SIDE_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={side === t.key}
                    className={`tab${side === t.key ? ' is-active' : ''}`}
                    onClick={() => setParams(t.key === 'kills' ? {} : { board: t.key })}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="panel">
                <div className="panel-head">
                  <h3>Top 10 {SIDE_TABS.find((t) => t.key === side)?.label}</h3>
                  <DataBadge />
                </div>
                {boards.loading && <BoardSkeleton rows={10} />}
                {boards.error && <BoardError />}
                {boards.data && side === 'kills' && <StatBoard rows={boards.data.kills} unit="Kills" />}
                {boards.data && side === 'killstreaks' && (
                  <StatBoard rows={boards.data.killstreaks} unit="Best Streak" />
                )}
                {boards.data && side === 'votes' && <VoteBoard votes={boards.data.votes} />}
              </div>
            </aside>
          </div>
        </Reveal>
      </section>
    </>
  )
}
