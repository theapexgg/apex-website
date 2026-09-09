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
import { SkinView3D } from '../components/SkinView3D'
import { SEASON } from '../config'
import { getLeaderboards, getSeasons } from '../lib/api'
import {
  boardFormat,
  groupForBoard,
  isPlayerBoardKey,
  isTeamBoardKey,
  PLAYER_BOARDS,
  PLAYER_GROUPS,
  playerBoardsIn,
  playerRows,
  TEAM_BOARDS,
  teamRows,
  type PlayerBoardKey,
  type PlayerGroupKey,
  type TeamBoardKey,
} from '../lib/board-catalog'
import { formatNumber } from '../lib/format'
import { preferredSkinId, rememberSkinUuid } from '../lib/skin'
import { useAsync } from '../lib/useAsync'
import type { Leaderboards, TeamRow } from '../types'

function TeamPodium({
  teams,
  seasonQs,
  unit = 'Points',
}: {
  teams: TeamRow[]
  seasonQs: string
  unit?: string
}) {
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
              <SkinView3D id={preferredSkinId(t.leaderUuid, t.leader)} variant="compact" alt={`${t.leader} skin`} />
            ) : (
              <span className="podium-emblem">{t.tag.slice(0, 2)}</span>
            )}
          </div>
          <div className="podium-name">{t.name}</div>
          <div className="podium-sub">{t.leader ? `Led by ${t.leader}` : `${t.members}/${t.maxMembers} Members`}</div>
          <div className="podium-value">
            {formatNumber(t.points)}
            <span>{unit}</span>
          </div>
        </Link>
      ))}
    </div>
  )
}

function rememberBoards(data: Leaderboards) {
  const remember = (rows: Array<{ name: string; uuid?: string }> | undefined) => {
    if (!rows) return
    for (const row of rows) rememberSkinUuid(row.name, row.uuid)
  }
  remember(data.kills)
  remember(data.killstreaks)
  remember(data.votes)
  if (data.players) {
    for (const rows of Object.values(data.players)) remember(rows)
  }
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

  const rawBoard = params.get('board') ?? 'kills'
  const side: PlayerBoardKey = isPlayerBoardKey(rawBoard) ? rawBoard : 'kills'
  const group: PlayerGroupKey = groupForBoard(side)
  const rawTeam = params.get('team') ?? 'points'
  const teamKey: TeamBoardKey = isTeamBoardKey(rawTeam) ? rawTeam : 'points'
  const teamMeta = TEAM_BOARDS.find((board) => board.key === teamKey) ?? TEAM_BOARDS[0]
  const playerMeta = PLAYER_BOARDS.find((board) => board.key === side) ?? PLAYER_BOARDS[0]
  const groupBoards = playerBoardsIn(group)

  usePageMeta(
    'Leaderboards | APEX Network',
    `Season ${season} rankings — Team Top, combat, events, bounties, and monthly votes.`,
  )

  const boards = useAsync(() => getLeaderboards(season), `full-boards-${season}-${refreshTick}`)

  useEffect(() => {
    if (boards.data) rememberBoards(boards.data)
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

  function patchParams(mutate: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params)
    mutate(next)
    setParams(next)
  }

  function setTeamTab(key: TeamBoardKey) {
    patchParams((next) => {
      if (key === 'points') next.delete('team')
      else next.set('team', key)
    })
  }

  function setBoardTab(key: PlayerBoardKey) {
    patchParams((next) => {
      if (key === 'kills') next.delete('board')
      else next.set('board', key)
    })
  }

  function setGroupTab(nextGroup: PlayerGroupKey) {
    if (nextGroup === group) return
    const first = playerBoardsIn(nextGroup)[0]
    if (first) setBoardTab(first.key)
  }

  const rankedTeams = boards.data ? teamRows(boards.data, teamKey) : []

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Season {season}{isLive ? '' : ' Archive'}</div>
        <h1>Leaderboards</h1>
        <p className="page-sub">
          Team Top on the Prize map is the live ranking. Combat, events, and bounties are bragging rights — weekly
          sprints still pay the top three every Monday.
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
                  <div className="section-title">{teamMeta.title}</div>
                </div>
                {isLive ? <RefreshBadge loading={boards.loading} /> : <DataBadge />}
              </div>
              <div className="tabs tabs--small" role="tablist" aria-label="Team leaderboard type">
                {TEAM_BOARDS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={teamKey === tab.key}
                    className={`tab${teamKey === tab.key ? ' is-active' : ''}`}
                    onClick={() => setTeamTab(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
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
              {boards.data && rankedTeams.length === 0 && (
                <div className="panel">
                  <BoardError message="No teams ranked yet" />
                </div>
              )}
              {boards.data && rankedTeams.length > 0 && (
                <>
                  {rankedTeams.length >= 3 && (
                    <TeamPodium teams={rankedTeams.slice(0, 3)} seasonQs={seasonQs} unit={teamMeta.unit} />
                  )}
                  {(rankedTeams.length < 3 || rankedTeams.length > 3) && (
                    <div className="panel">
                      <div className="panel-head">
                        <h3>{rankedTeams.length >= 3 ? 'Full Standings' : teamMeta.title}</h3>
                      </div>
                      <TeamBoard
                        teams={rankedTeams.length >= 3 ? rankedTeams.slice(3) : rankedTeams}
                        spotlight={rankedTeams.length < 3}
                        maxValue={rankedTeams[0]?.points}
                        seasonQs={seasonQs}
                        unit={teamMeta.unit}
                        championLabel={teamMeta.champion}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <aside className="boards-side">
              <div className="tabs tabs--groups" role="tablist" aria-label="Player leaderboard group">
                {PLAYER_GROUPS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={group === tab.key}
                    className={`tab${group === tab.key ? ' is-active' : ''}`}
                    onClick={() => setGroupTab(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {groupBoards.length > 1 && (
                <div className="tabs tabs--small" role="tablist" aria-label="Player leaderboard type">
                  {groupBoards.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={side === tab.key}
                      className={`tab${side === tab.key ? ' is-active' : ''}`}
                      onClick={() => setBoardTab(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="panel">
                <div className="panel-head">
                  <h3>Top 10 {playerMeta.label}</h3>
                  <DataBadge />
                </div>
                {'note' in playerMeta && playerMeta.note ? <p className="boards-note">{playerMeta.note}</p> : null}
                {boards.loading && <BoardSkeleton rows={10} />}
                {boards.error && <BoardError />}
                {boards.data && side === 'votes' && (
                  <VoteBoard votes={boards.data.votes} seasonQs={seasonQs} />
                )}
                {boards.data && side !== 'votes' && (
                  <StatBoard
                    rows={playerRows(boards.data, side)}
                    unit={playerMeta.unit}
                    seasonQs={seasonQs}
                    championLabel={playerMeta.champion}
                    format={boardFormat(playerMeta)}
                  />
                )}
              </div>
            </aside>
          </div>
        </Reveal>
      </section>
    </>
  )
}
