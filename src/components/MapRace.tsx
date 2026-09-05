import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { formatNumber } from '../lib/format'
import { preferredSkinId } from '../lib/skin'
import type { TeamRow } from '../types'
import { BoardError, TrendMark } from './Boards'
import { SkinImg } from './SkinImg'

const DESKTOP_LANES = 8
const MOBILE_HIDE_FROM = 6

function rankTone(rank: number): string {
  return rank <= 3 ? ` rank-${rank}` : ''
}

function fillPct(points: number, max: number): number {
  if (max <= 0) return 0
  return Math.max(0, Math.min(100, (points / max) * 100))
}

function gapCopy(team: TeamRow, first: TeamRow, second: TeamRow | undefined, paid: TeamRow | undefined): string {
  if (team.rank === 1) {
    if (!second) return 'Leads'
    return `Leads by ${formatNumber(first.points - second.points)}`
  }
  if (team.rank <= 3 || !paid) {
    return `${formatNumber(first.points - team.points)} back`
  }
  const toPaid = paid.points - team.points
  if (toPaid <= 0) return `${formatNumber(first.points - team.points)} back`
  return `${formatNumber(toPaid)} to paid`
}

function RunnerFace({ team, size = 36 }: { team: TeamRow; size?: number }) {
  if (team.leader) {
    return (
      <SkinImg
        className="map-pack-head"
        id={preferredSkinId(team.leaderUuid, team.leader)}
        kind="face"
        size={32}
        alt=""
        width={size}
        height={size}
      />
    )
  }
  return (
    <span className="map-pack-mono" aria-hidden="true">
      {team.tag.slice(0, 2)}
    </span>
  )
}

function RaceSkeleton() {
  return (
    <div className="map-pack is-skel" aria-hidden="true">
      <div className="map-pack-rail">
        <div className="map-pack-track">
          <div className="map-pack-bed" />
        </div>
      </div>
      <div className="map-pack-board">
        {Array.from({ length: 5 }, (_, i) => (
          <div className="map-pack-row is-skel" key={i}>
            <span className="map-lane-skel" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function formatPayoutClock(ms: number): string {
  if (ms <= 0) return 'now'
  const totalSec = Math.ceil(ms / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  if (days > 0) return `${days}d ${hours}h ${mins}m`
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`
  return `${mins}m ${secs}s`
}

export function MapRace({
  teams,
  loading,
  error,
  week,
  clock,
  badge,
}: {
  teams: TeamRow[]
  loading?: boolean
  error?: boolean
  week?: number | null
  clock?: string | null
  badge?: ReactNode
}) {
  const shown = teams.slice(0, DESKTOP_LANES)
  const first = shown[0]
  const second = shown[1]
  const paid = shown[2]
  const max = first?.points ?? 0
  const paidPct = paid ? fillPct(paid.points, Math.max(max, 1)) : 100

  const [activeTag, setActiveTag] = useState<string | null>(null)
  const active = shown.find((t) => t.tag === activeTag) ?? null

  const weekLine =
    week != null
      ? clock
        ? `Week ${week} · Monday in ${clock}`
        : `Week ${week}`
      : clock
        ? `Monday in ${clock}`
        : null

  return (
    <div className="map-race">
      <div className="map-race-head">
        <div>
          <div className="map-race-title">Team Top</div>
          {weekLine && <p className="map-race-clock">{weekLine}</p>}
        </div>
        <div className="map-race-tools">
          {badge}
          <Link className="view-all" to="/leaderboards">
            Full boards &rarr;
          </Link>
        </div>
      </div>

      {loading && <RaceSkeleton />}
      {error && !loading && <BoardError />}
      {!loading && !error && shown.length === 0 && <BoardError message="No teams ranked yet" />}

      {!loading && !error && first && (
        <div
          className="map-pack"
          style={{ '--paid': `${paidPct}%` } as CSSProperties}
          onMouseLeave={() => setActiveTag(null)}
        >
          <div className="map-pack-rail" role="list" aria-label="Team race positions">
            <div className="map-pack-legend" aria-hidden="true">
              <span>Start</span>
              <span className="map-pack-legend-paid">Paid Monday</span>
              <span>Finish</span>
            </div>

            <div className="map-pack-track">
              <div className="map-pack-bed">
                <span className="map-pack-wash" />
                <span className="map-pack-gate" />
              </div>

              {[...shown].reverse().map((team) => {
                const i = team.rank - 1
                const fill = fillPct(team.points, Math.max(max, 1))
                const gap = gapCopy(team, first, second, paid)
                const isActive = active?.tag === team.tag
                return (
                  <Link
                    key={team.tag}
                    role="listitem"
                    className={`map-pack-runner${rankTone(team.rank)}${isActive ? ' is-active' : ''}${i + 1 >= MOBILE_HIDE_FROM ? ' map-pack-runner--desk' : ''}`}
                    to={`/teams/${encodeURIComponent(team.tag)}`}
                    style={
                      {
                        '--fill': `${fill}%`,
                        zIndex: isActive ? 30 : shown.length - i,
                      } as CSSProperties
                    }
                    onMouseEnter={() => setActiveTag(team.tag)}
                    onFocus={() => setActiveTag(team.tag)}
                    aria-label={`${team.rank}. ${team.name}, ${formatNumber(team.points)} points. ${gap}${team.leader ? `. Led by ${team.leader}` : ''}`}
                  >
                    <RunnerFace team={team} size={team.rank === 1 ? 42 : 34} />
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="map-pack-board">
            {shown.map((team, i) => {
              const gap = gapCopy(team, first, second, paid)
              const isActive = active?.tag === team.tag
              return (
                <Link
                  key={team.tag}
                  className={`map-pack-row${rankTone(team.rank)}${isActive ? ' is-active' : ''}${i + 1 >= MOBILE_HIDE_FROM ? ' map-pack-row--desk' : ''}`}
                  to={`/teams/${encodeURIComponent(team.tag)}`}
                  onMouseEnter={() => setActiveTag(team.tag)}
                  onFocus={() => setActiveTag(team.tag)}
                >
                  <div className="map-pack-row-rank">
                    {team.rank}
                    <TrendMark trend={team.trend} />
                  </div>
                  <div className="map-pack-row-name">{team.name}</div>
                  <div className="map-pack-row-pts">{formatNumber(team.points)}</div>
                  <div className="map-pack-row-gap">{gap}</div>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
