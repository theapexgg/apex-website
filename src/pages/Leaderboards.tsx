import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BoardError,
  BoardSkeleton,
  DataBadge,
  nextGlobalRefreshAt,
  RefreshBadge,
  StatBoard,
  TeamBoard,
  TrendMark,
  VoteBoard,
} from '../components/Boards'
import { Reveal } from '../components/Reveal'
import { SeasonSwitcher } from '../components/SeasonSwitcher'
import { usePageMeta } from '../components/Seo'
import { SEASON } from '../config'
import { getLeaderboards, getSeasons } from '../lib/api'
import { formatNumber } from '../lib/format'
import { rememberSkinUuid } from '../lib/skin'
import { useAsync } from '../lib/useAsync'
import type { TeamRow } from '../types'
import { SkinImg } from '../components/SkinImg'

const SIDE_TABS = [
  { key: 'kills', label: 'Kills', unit: 'Kills' },
  { key: 'killstreaks', label: 'Killstreaks', unit: 'Best Streak' },
  { key: 'votes', label: 'Votes', unit: 'Votes' },
] as const

type SideKey = (typeof SIDE_TABS)[number]['key']

function TeamPodium({ teams, seasonQs }: { teams: TeamRow[]; seasonQs: string }) {
  if (teams.length < 3) return null
  const ordered = [teams[1], teams[0], teams[2]]
  return (
    <div className="podium">
      {ordered.map((t) => (
        <Link
          className={`podium-card p${t.rank}`}
          to={`/teams/${encodeURIComponent(t.tag)}${seasonQs}`}
          key={t.tag}
        >
          <div className="podium-rank">
            #{t.rank}
            <TrendMark trend={t.trend} />
          </div>
          <div className="podium-skin">
            {t.leader ? (
              <SkinImg
                id={t.leaderUuid || t.leader}
                kind="bust"
                alt={`${t.leader} skin`}
                width={88}
                height={142}
                loading="lazy"
              />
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
  const [params, setParams] = useSearchParams()
  const [refreshTick, setRefreshTick] = useState(0)
  const seasons = useAsync(getSeasons, 'seasons')
  const currentSeason = seasons.data?.current ?? SEASON.number
  const parsed = Number.parseInt(params.get('season') || '', 10)
  const season = Number.isFinite(parsed) && parsed > 0 ? parsed : currentSeason
  const isLive = season === currentSeason
  const seasonQs = !isLive ? `?season=${season}` : ''

  usePageMeta('Leaderboards | APEX Network', `Season ${season} rankings — Team Top, kills, killstreaks, and monthly votes.`)

  const raw = params.get('board') ?? 'kills'
  const side: SideKey = (SIDE_TABS.some((t) => t.key === raw) ? raw : 'kills') as SideKey
  const boards = useAsync(() => getLeaderboards(season), `full-boards-${season}-${refreshTick}`)

  useEffect(() => {
    const data = boards.data
    if (!data) return
    for (const row of data.kills) rememberSkinUuid(row.name, row.uuid)
    for (const row of data.killstreaks) rememberSkinUuid(row.name, row.uuid)
    for (const row of data.votes) rememberSkinUuid(row.name, row.uuid)
  }, [boards.data])

  useEffect(() => {
    if (!isLive) return
    let target = nextGlobalRefreshAt()
    const id = window.setInterval(() => {
      if (Date.now() < target) return
      setRefreshTick((n) => n + 1)
      target = nextGlobalRefreshAt()
    }, 1000)
    return () => window.clearInterval(id)
  }, [isLive])

  function setBoardTab(key: SideKey) {
    const next = new URLSearchParams(params)
    if (key === 'kills') next.delete('board')
    else next.set('board', key)
    setParams(next)
  }

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Season {season}{isLive ? '' : ' Archive'}</div>
        <h1>Leaderboards</h1>
        <p className="page-sub">
          Team Top on the Prize map is the live ranking. Weekly sprints pay the top three every Monday — $150 cash to
          first, store credit to second and third. The OP realm pays store credit only. Votes pay store credit monthly.
        </p>
        {seasons.data && <SeasonSwitcher current={seasons.data.current} available={seasons.data.available} />}
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="boards-layout">
            <div className="boards-main">
              <div className="section-head">
                <div>
                  <div className="section-eyebrow">Season ranking</div>
                  <div className="section-title">Team Top</div>
                </div>
                {isLive ? <RefreshBadge loading={boards.loading} /> : <DataBadge />}
              </div>
              {boards.loading && (
                <div className="panel">
                  <BoardSkeleton rows={10} />
                </div>
              )}
              {boards.error && (
                <div className="panel">
                  <BoardError message={isLive ? undefined : 'Season archive unavailable'} />
                </div>
              )}
              {boards.data && (
                <>
                  <TeamPodium teams={boards.data.teams.slice(0, 3)} seasonQs={seasonQs} />
                  <div className="panel">
                    <div className="panel-head">
                      <h3>Full Standings</h3>
                    </div>
                    <TeamBoard
                      teams={boards.data.teams.slice(3)}
                      spotlight={false}
                      maxValue={boards.data.teams[0]?.points}
                      seasonQs={seasonQs}
                    />
                  </div>
                </>
              )}
            </div>

            <aside className="boards-side">
              <div className="tabs tabs--small" role="tablist" aria-label="Player leaderboard type">
                {SIDE_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={side === t.key}
                    className={`tab${side === t.key ? ' is-active' : ''}`}
                    onClick={() => setBoardTab(t.key)}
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
                {boards.data && side === 'kills' && (
                  <StatBoard rows={boards.data.kills} unit="Kills" seasonQs={seasonQs} />
                )}
                {boards.data && side === 'killstreaks' && (
                  <StatBoard rows={boards.data.killstreaks} unit="Best Streak" seasonQs={seasonQs} />
                )}
                {boards.data && side === 'votes' && (
                  <VoteBoard votes={boards.data.votes} seasonQs={seasonQs} />
                )}
              </div>
            </aside>
          </div>
        </Reveal>
      </section>
    </>
  )
}
