import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { IS_LIVE_DATA, LEADERBOARD_REFRESH_MS, VOTE_REWARDS } from '../config'
import { formatKdr, formatNumber } from '../lib/format'
import { rememberSkinUuid, preferredSkinId } from '../lib/skin'
import type { StatRow, TeamRow, Trend, VoteRow } from '../types'
import { SkinImg } from './SkinImg'
import { SkinView3D } from './SkinView3D'

function rankClass(rank: number): string {
  return rank <= 3 ? ` rank-${rank}` : ''
}

/** Next shared refresh boundary (same for every visitor / page load). */
export function nextGlobalRefreshAt(now = Date.now(), intervalMs = LEADERBOARD_REFRESH_MS): number {
  return Math.ceil((now + 1) / intervalMs) * intervalMs
}

/** "Live" when API_BASE is configured, honest "Preview" until then. */
export function DataBadge() {
  if (IS_LIVE_DATA) {
    return (
      <span className="live-tag">
        <span className="dot" aria-hidden="true" />
        Live
      </span>
    )
  }
  return (
    <span className="preview-tag" title="Sample data — live sync coming with the season API">
      <span className="dot" aria-hidden="true" />
      Preview
    </span>
  )
}

function formatRefreshLeft(ms: number): string {
  if (ms <= 0) return 'Updating…'
  const totalSec = Math.ceil(ms / 1000)
  if (totalSec < 60) return `Updating in ${totalSec}s`
  const totalMin = Math.ceil(totalSec / 60)
  if (totalMin < 60) return `Updating in ${totalMin}m`
  const hours = Math.floor(totalMin / 60)
  const mins = totalMin % 60
  if (mins === 0) return `Updating in ${hours}h`
  return `Updating in ${hours}h ${mins}m`
}

/** Wall-clock countdown to the next global leaderboard refresh slot. */
export function RefreshBadge({ loading }: { loading?: boolean }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const label = loading ? 'Updating…' : formatRefreshLeft(nextGlobalRefreshAt(now) - now)

  return (
    <span className="refresh-tag" title="Shared refresh window for all visitors">
      <span className="dot" aria-hidden="true" />
      {label}
    </span>
  )
}

export function BoardSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div className="skeleton-row" key={i}>
          <div className="skeleton-bar" style={{ width: 20 }} />
          <div className="skeleton-bar" style={{ width: `${45 + ((i * 13) % 30)}%` }} />
          <div className="skeleton-bar" style={{ width: 52 }} />
        </div>
      ))}
    </div>
  )
}

export function BoardError({ message = 'Leaderboard unavailable' }: { message?: string }) {
  return <div className="state-note">{message}</div>
}

const trendGlyph = { up: '\u25B2', down: '\u25BC', flat: '\u2014' } as const

export function TrendMark({ trend, className = '' }: { trend: Trend; className?: string }) {
  const label = trend === 'up' ? 'Moved up' : trend === 'down' ? 'Moved down' : 'Unchanged'
  return (
    <span className={`trend ${trend}${className ? ` ${className}` : ''}`} title={label} aria-label={label}>
      {trendGlyph[trend]}
    </span>
  )
}

function formatBoardValue(value: number, format?: 'number' | 'kdr'): string {
  if (format === 'kdr') return formatKdr(value)
  return formatNumber(Number.isInteger(value) ? value : Math.round(value))
}

/** #1 spotlight with a full-body render — the podium treatment for player boards. */
function PlayerChampion({
  name,
  uuid,
  value,
  unit,
  label,
  badge,
  trend,
  seasonQs = '',
  format = 'number',
}: {
  name: string
  uuid?: string
  value: number
  unit: string
  /** Eyebrow copy, e.g. "Most Votes" / "Most Kills" */
  label: string
  badge?: string
  trend?: Trend
  seasonQs?: string
  format?: 'number' | 'kdr'
}) {
  return (
    <Link className="champ" to={`/players/${encodeURIComponent(name)}${seasonQs}`}>
      <span className="champ-num" aria-hidden="true">
        1
      </span>
      <div className="champ-skin">
        <SkinView3D id={preferredSkinId(uuid, name)} variant="compact" alt={`${name} skin`} />
      </div>
      <div className="champ-id">
        <div className="champ-eyebrow">
          <span className="champ-medal">#1</span> {label}
          {trend ? <TrendMark trend={trend} className="trend-lg" /> : null}
        </div>
        <div className="champ-name">
          {name}
          {badge && <span className="board-badge">{badge}</span>}
        </div>
      </div>
      <div className="champ-value">
        {formatBoardValue(value, format)}
        <span>{unit}</span>
      </div>
    </Link>
  )
}

/** #1 spotlight for the team board — full-body leader skin when known, tag emblem otherwise. */
function TeamChampion({
  team,
  seasonQs = '',
  unit = 'Points',
  championLabel = 'Most Points',
}: {
  team: TeamRow
  seasonQs?: string
  unit?: string
  championLabel?: string
}) {
  return (
    <Link className="champ champ--team" to={`/teams/${encodeURIComponent(team.tag)}${seasonQs}`}>
      <span className="champ-num" aria-hidden="true">
        1
      </span>
      <div className="champ-skin champ-skin--head">
        {team.leader ? (
          <SkinView3D id={preferredSkinId(team.leaderUuid, team.leader)} variant="compact" alt={`${team.leader} skin`} />
        ) : (
          <span className="champ-emblem">{team.tag.slice(0, 2)}</span>
        )}
      </div>
      <div className="champ-id">
        <div className="champ-eyebrow">
          <span className="champ-medal">#1</span> {championLabel}
          <TrendMark trend={team.trend} className="trend-lg" />
        </div>
        <div className="champ-name">{team.name}</div>
        <div className="champ-sub">
          {team.members}/{team.maxMembers} Members{team.leader ? ` \u00B7 Led by ${team.leader}` : ''}
        </div>
      </div>
      <div className="champ-side">
        <div className="champ-value">
          {formatNumber(team.points)}
          <span>{unit}</span>
        </div>
      </div>
    </Link>
  )
}

export function TeamBoard({
  teams,
  spotlight = true,
  maxValue,
  seasonQs = '',
  unit = 'Points',
  championLabel = 'Most Points',
}: {
  teams: TeamRow[]
  spotlight?: boolean
  /** Value the relative bars are scaled against — pass rank #1's points when rows are pre-sliced. */
  maxValue?: number
  seasonQs?: string
  unit?: string
  championLabel?: string
}) {
  if (teams.length === 0) return <BoardError message="No teams ranked yet" />
  const first = teams[0]
  const useSpotlight = spotlight && first.rank === 1
  const rows = useSpotlight ? teams.slice(1) : teams
  const max = maxValue ?? first.points
  return (
    <div>
      {useSpotlight && (
        <TeamChampion team={first} seasonQs={seasonQs} unit={unit} championLabel={championLabel} />
      )}
      {rows.map((t) => (
        <Link
          className={`board-row has-avatar${rankClass(t.rank)}`}
          to={`/teams/${encodeURIComponent(t.tag)}${seasonQs}`}
          key={t.tag}
          style={{ '--fill': `${Math.round((t.points / max) * 100)}%` } as CSSProperties}
        >
          <div className="board-rank">
            {t.rank}
            <TrendMark trend={t.trend} />
          </div>
          {t.leader ? (
            <SkinImg
              className="skin-head"
              id={preferredSkinId(t.leaderUuid, t.leader)}
              kind="face"
              size={32}
              alt=""
              width={28}
              height={28}
              loading="lazy"
            />
          ) : (
            <span className="team-mono" aria-hidden="true">
              {t.tag.slice(0, 2)}
            </span>
          )}
          <div className="board-name">
            {t.name}
            <small>
              {t.members}/{t.maxMembers} Members
            </small>
            {t.membersPreview && t.membersPreview.length > 0 && (
              <span className="mini-names">
                {t.membersPreview.map((m) => (
                  <span
                    key={m}
                    className={m === t.leader ? 'lead' : undefined}
                    title={m === t.leader ? `${m} — Leader` : m}
                  >
                    {m}
                  </span>
                ))}
              </span>
            )}
          </div>
          <div className="board-value">
            {formatNumber(t.points)}
            <span>{unit}</span>
          </div>
        </Link>
      ))}
    </div>
  )
}

export function VoteBoard({
  votes,
  showRewards = true,
  spotlight = true,
  maxValue,
  seasonQs = '',
}: {
  votes: VoteRow[]
  showRewards?: boolean
  spotlight?: boolean
  maxValue?: number
  seasonQs?: string
}) {
  if (votes.length === 0) {
    return (
      <div className="state-note">
        No votes recorded this month — <Link to="/vote">vote here</Link>
      </div>
    )
  }
  for (const row of votes) rememberSkinUuid(row.name, row.uuid)
  const first = votes[0]
  const useSpotlight = spotlight && first.rank === 1
  const rows = useSpotlight ? votes.slice(1) : votes
  const firstReward = showRewards ? VOTE_REWARDS.find((r) => r.rank === 1) : undefined
  const max = maxValue ?? first.votes
  return (
    <div>
      {useSpotlight && (
        <PlayerChampion
          name={first.name}
          uuid={first.uuid}
          value={first.votes}
          unit="Votes"
          label="Most Votes"
          badge={firstReward ? `$${firstReward.credit} Credit` : undefined}
          seasonQs={seasonQs}
        />
      )}
      {rows.map((v) => {
        const reward = showRewards ? VOTE_REWARDS.find((r) => r.rank === v.rank) : undefined
        return (
          <Link
            className={`board-row${rankClass(v.rank)}`}
            to={`/players/${encodeURIComponent(v.name)}${seasonQs}`}
            key={v.name}
            style={{ '--fill': `${Math.round((v.votes / max) * 100)}%` } as CSSProperties}
          >
            <div className="board-rank">{v.rank}</div>
            <div className="board-name">
              {v.name}
              {reward && <span className="board-badge">${reward.credit} Credit</span>}
            </div>
            <div className="board-value">
              {formatNumber(v.votes)}
              <span>Votes</span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

export function StatBoard({
  rows,
  unit,
  spotlight = true,
  maxValue,
  seasonQs = '',
  championLabel,
  format = 'number',
}: {
  rows: StatRow[]
  unit: string
  spotlight?: boolean
  maxValue?: number
  seasonQs?: string
  championLabel?: string
  format?: 'number' | 'kdr'
}) {
  if (rows.length === 0) return <BoardError message="No stats recorded yet" />
  for (const row of rows) rememberSkinUuid(row.name, row.uuid)
  const first = rows[0]
  const useSpotlight = spotlight && first.rank === 1
  const list = useSpotlight ? rows.slice(1) : rows
  const max = maxValue ?? first.value
  const label = championLabel || (unit === 'Best Streak' ? 'Most Streak' : `Most ${unit}`)
  return (
    <div>
      {useSpotlight && (
        <PlayerChampion
          name={first.name}
          uuid={first.uuid}
          value={first.value}
          unit={unit}
          label={label}
          trend={first.trend ?? 'flat'}
          seasonQs={seasonQs}
          format={format}
        />
      )}
      {list.map((r) => (
        <Link
          className={`board-row has-avatar${rankClass(r.rank)}`}
          to={`/players/${encodeURIComponent(r.name)}${seasonQs}`}
          key={r.name}
          style={{ '--fill': `${Math.round((r.value / max) * 100)}%` } as CSSProperties}
        >
          <div className="board-rank">
            {r.rank}
            <TrendMark trend={r.trend ?? 'flat'} />
          </div>
          <SkinImg
            className="skin-head"
            id={preferredSkinId(r.uuid, r.name)}
            kind="face"
            size={32}
            alt=""
            width={28}
            height={28}
            loading="lazy"
          />
          <div className="board-name">{r.name}</div>
          <div className="board-value">
            {formatBoardValue(r.value, format)}
            <span>{unit}</span>
          </div>
        </Link>
      ))}
    </div>
  )
}
