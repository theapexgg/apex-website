import type { CSSProperties } from 'react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AwardEditor, AwardGrid } from '../components/Awards'
import { useAuth } from '../components/AuthProvider'
import { PlayerCombatChart, PlayerCombatChartSkeleton } from '../components/PlayerCombatChart'
import { Reveal } from '../components/Reveal'
import { SeasonSwitcher } from '../components/SeasonSwitcher'
import { usePageMeta } from '../components/Seo'
import { SkinView3D } from '../components/SkinView3D'
import { SEASON } from '../config'
import { findStaff } from '../data/staff'
import { getPlayer, getSeasons } from '../lib/api'
import { saveAwardPrefs } from '../lib/auth'
import { displayClanRole, formatKdr, formatMonthYear, formatNumber, formatPlaytime, formatTimeAgo } from '../lib/format'
import { preferredSkinId } from '../lib/skin'
import { buildModeBreakdown } from '../lib/player-stats'
import { useAsync } from '../lib/useAsync'
import type { PlayerProfile } from '../types'

function formatPercent(value: number): string {
  return `${value.toFixed(value >= 10 ? 1 : 2)}%`
}

function boardHref(board: string, season: number, isLive: boolean): string {
  const qs = new URLSearchParams()
  if (!isLive) qs.set('season', String(season))
  if (board !== 'kills') qs.set('board', board)
  const query = qs.toString()
  return query ? `/leaderboards?${query}` : '/leaderboards'
}

function StatTile({
  label,
  value,
  note,
  rank,
  href,
}: {
  label: string
  value: string
  note?: string
  rank?: number
  href?: string
}) {
  const body = (
    <>
      <div className="pp-tile-head">
        <span className="pp-tile-label">{label}</span>
        {rank ? <span className="pp-tile-rank">#{rank}</span> : null}
      </div>
      <div className="pp-tile-value">{value}</div>
      {note ? <div className="pp-tile-note">{note}</div> : null}
    </>
  )
  if (href) {
    return (
      <Link className="pp-tile is-link" to={href}>
        {body}
      </Link>
    )
  }
  return <div className="pp-tile">{body}</div>
}

function SideCard({
  kicker,
  title,
  value,
  note,
  fill,
  href,
}: {
  kicker: string
  title: string
  value: string
  note: string
  fill?: number
  href?: string
}) {
  const inner = (
    <>
      <div className="pp-side-kicker">{kicker}</div>
      <div className="pp-side-title">{title}</div>
      <div className="pp-side-value">{value}</div>
      {fill != null ? (
        <div className="pp-side-track" aria-hidden="true">
          <span style={{ width: `${Math.max(4, Math.min(100, fill))}%` }} />
        </div>
      ) : null}
      <div className="pp-side-note">{note}</div>
    </>
  )
  if (href) {
    return (
      <Link className="pp-side-card is-link" to={href}>
        {inner}
      </Link>
    )
  }
  return <div className="pp-side-card">{inner}</div>
}

function presenceServerLabel(server?: string): string {
  return (server || 'UNKNOWN').trim().toUpperCase() || 'UNKNOWN'
}

function presenceLabel(presence: NonNullable<PlayerProfile['presence']>): string {
  if (presence.state === 'banned') return 'BANNED'
  const server = presenceServerLabel(presence.server)
  if (presence.state === 'online') return `ACTIVE ON [${server}]`
  if (presence.lastSeenAt) {
    return `LAST SEEN ${formatTimeAgo(presence.lastSeenAt)} AGO ON ${server}`
  }
  return `LAST SEEN ON ${server}`
}

function ProfileLoading({ name }: { name: string }) {
  return (
    <div className="pp">
      <div className="pp-preview pp-preview-loading">
        <div className="pp-preview-main">
          <div className="profile-skin-stage pp-skin-skel" />
          <div className="pp-identity">
            <div className="section-eyebrow">Season Profile</div>
            <div className="profile-name pp-name-skel">{name || '…'}</div>
            <p className="pp-loading-copy">Loading combat preview…</p>
          </div>
        </div>
        <PlayerCombatChartSkeleton />
      </div>
    </div>
  )
}

function ProfileBody({ p, season, isLive }: { p: PlayerProfile; season: number; isLive: boolean }) {
  const { me, refresh } = useAuth()
  const [awards, setAwards] = useState(p.awards)
  const [featured, setFeatured] = useState(p.featuredAward ?? null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const isOwner = Boolean(me && (me.uuid === p.uuid || me.ign.toLowerCase() === p.name.toLowerCase()))

  async function onSaveAwards(order: string[], featuredId: string | null) {
    setBusy(true)
    setNote(null)
    try {
      await saveAwardPrefs(order, featuredId)
      const byId = new Map(awards.map((a) => [a.id, a]))
      const next = order.map((id) => byId.get(id)).filter(Boolean) as typeof awards
      const feat = featuredId ? byId.get(featuredId) || null : null
      setAwards(feat ? [feat, ...next.filter((a) => a.id !== feat.id)] : next)
      setFeatured(feat)
      setNote('Accolades saved.')
      await refresh()
    } catch {
      setNote('Could not save accolades.')
    } finally {
      setBusy(false)
    }
  }
  const modes = buildModeBreakdown(p.modeStats)
  const seasonQs = !isLive ? `?season=${season}` : ''
  const staff = findStaff(p.name)
  const fightTotal = p.kills + p.deaths
  const killShare = fightTotal > 0 ? Math.round((p.kills / fightTotal) * 100) : 50
  const duelTotal = p.duels.wins + p.duels.losses
  const hasDuels = duelTotal > 0
  const hasHunt = p.bounties.current > 0 || p.bounties.totalEarned > 0 || p.bounties.claimed > 0
  const xpNext = p.profile.xpForNextLevel ?? 0
  const xpInto = p.profile.xpIntoLevel ?? 0
  const xpFill = xpNext > 0 ? (xpInto / xpNext) * 100 : undefined
  const hasLevel = p.profile.xp > 0 || (p.profile.level != null && p.profile.level > 0)
  const sideCount = Number(hasDuels) + Number(hasHunt) + Number(hasLevel)
  const modeMax = Math.max(...modes.map((m) => m.score), 1)

  const ranks = (
    [
      p.ranks.kills && { n: p.ranks.kills, label: 'Kills', board: 'kills' },
      p.ranks.killstreaks && { n: p.ranks.killstreaks, label: 'Streaks', board: 'killstreaks' },
      p.ranks.votes && { n: p.ranks.votes, label: 'Votes', board: 'votes' },
      p.ranks.assists && { n: p.ranks.assists, label: 'Assists', board: 'assists' },
      p.ranks.duels && { n: p.ranks.duels, label: 'Duels', board: 'duels' },
    ] as const
  ).filter(Boolean) as { n: number; label: string; board: string }[]

  return (
    <div className="pp">
      <section className="pp-preview">
        <div className="pp-preview-main">
          <div className="profile-skin-stage">
            <SkinView3D className="profile-skin" id={preferredSkinId(p.uuid, p.name)} variant="stage" />
          </div>

          <div className="pp-identity">
            <div className="section-eyebrow">Season {season} Profile</div>
            <div className="pp-name-row">
              <h1 className="profile-name">{p.name}</h1>
              {p.presence ? (
                <span className={`pp-presence pp-presence--${p.presence.state}`}>
                  {presenceLabel(p.presence)}
                </span>
              ) : null}
            </div>

            <div className="profile-tags">
              {staff && <span className="chip staff">Staff · {staff.role}</span>}
              {p.networkRank ? (
                <span className={`chip rank rank-${p.networkRank.id}`}>{p.networkRank.label}</span>
              ) : null}
              {p.clan ? (
                <Link className="chip gold" to={`/teams/${encodeURIComponent(p.clan.tag)}${seasonQs}`}>
                  {p.clan.name} · {displayClanRole(p.clan.role)}
                </Link>
              ) : (
                <span className="chip">No Team</span>
              )}
              {p.streak > 1 && <span className="chip gold">On a {p.streak} Killstreak</span>}
              <span className="chip">{formatPlaytime(p.playtimeSeconds)} Playtime</span>
              {p.firstJoin && <span className="chip">Since {formatMonthYear(p.firstJoin)}</span>}
            </div>

            <div className="pp-headline-stats" aria-label="Headline stats">
              <div>
                <b>{formatNumber(p.kills)}</b>
                <span>Kills</span>
              </div>
              <div>
                <b>{formatKdr(p.kdr)}</b>
                <span>KDR</span>
              </div>
              <div>
                <b>{p.bestStreak}</b>
                <span>Best Streak</span>
              </div>
              <div>
                <b>{p.streak}</b>
                <span>Live Streak</span>
              </div>
            </div>

            {ranks.length > 0 && (
              <div className="pp-ranks" aria-label="Season ranks">
                {ranks.map((r) => (
                  <Link
                    className="pp-rank"
                    to={boardHref(r.board, season, isLive)}
                    key={r.label}
                    title={`Open ${r.label} leaderboard`}
                  >
                    <b>#{r.n}</b>
                    <span>{r.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <PlayerCombatChart player={p} />
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Combat</div>
              <div className="section-title">Season Record</div>
            </div>
            <Link className="tp-text-link" to={boardHref('kills', season, isLive)}>
              Boards →
            </Link>
          </div>

          <div className="tp-pressure" aria-label="Kill pressure">
            <div className="tp-pressure-top">
              <span>Kill pressure</span>
              <b>
                {formatNumber(p.kills)} <i>/</i> {formatNumber(p.deaths)}
              </b>
            </div>
            <div className="tp-pressure-track" aria-hidden="true">
              <span style={{ width: `${killShare}%` }} />
            </div>
            <div className="tp-pressure-labels">
              <span>{killShare}% kills</span>
              <span>{100 - killShare}% deaths</span>
            </div>
          </div>

          <div className="pp-tile-grid">
            <StatTile
              label="Assists"
              value={formatNumber(p.assists)}
              rank={p.ranks.assists}
              href={boardHref('assists', season, isLive)}
            />
            <StatTile
              label="Targets"
              value={formatNumber(p.targetKills)}
              note="Bounty eliminations"
              href={boardHref('targets', season, isLive)}
            />
            <StatTile
              label="Votes"
              value={formatNumber(p.monthlyVotes)}
              note="This month"
              rank={p.ranks.votes}
              href={boardHref('votes', season, isLive)}
            />
            <StatTile label="Deaths" value={formatNumber(p.deaths)} />
          </div>
        </Reveal>
      </section>

      {sideCount > 0 && (
        <section className="block">
          <Reveal className="section-inner">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Arena</div>
                <div className="section-title">Duels &amp; Hunt</div>
              </div>
            </div>
            <div className={`pp-side-grid cols-${sideCount}`}>
              {hasDuels && (
                <SideCard
                  kicker="Duels"
                  title="Win rate"
                  value={formatPercent(p.duels.winRate)}
                  note={`${formatNumber(p.duels.wins)}–${formatNumber(p.duels.losses)} · ${duelTotal} fights`}
                  fill={p.duels.winRate}
                  href={boardHref('duels', season, isLive)}
                />
              )}
              {hasHunt && (
                <SideCard
                  kicker="Wanted"
                  title={p.bounties.current > 0 ? 'On head' : p.bounties.totalEarned > 0 ? 'Earned' : 'Claims'}
                  value={formatNumber(
                    Math.round(
                      p.bounties.current > 0
                        ? p.bounties.current
                        : p.bounties.totalEarned > 0
                          ? p.bounties.totalEarned
                          : p.bounties.claimed,
                    ),
                  )}
                  note={`${formatNumber(Math.round(p.bounties.totalEarned))} earned · ${formatNumber(p.bounties.claimed)} claimed`}
                  href={boardHref('wanted', season, isLive)}
                />
              )}
              {hasLevel && (
                <SideCard
                  kicker="Network"
                  title={p.profile.level != null ? `Level ${p.profile.level}` : 'XP'}
                  value={formatNumber(p.profile.xp)}
                  note={
                    xpNext > 0
                      ? `${formatNumber(xpInto)} / ${formatNumber(xpNext)} into next`
                      : 'Profile XP'
                  }
                  fill={xpFill}
                />
              )}
            </div>
          </Reveal>
        </section>
      )}

      {modes.length > 0 && (
        <section className="block">
          <Reveal className="section-inner">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Events</div>
                <div className="section-title">Minigames</div>
              </div>
              <Link className="tp-text-link" to={boardHref('ffa_kills', season, isLive)}>
                Event boards →
              </Link>
            </div>
            <ul className="pp-event-grid">
              {modes.map((mode, i) => {
                const primaryIsKills = mode.kills > 0
                const primary = primaryIsKills ? mode.kills : mode.wins
                const unit = primaryIsKills ? (mode.kills === 1 ? 'kill' : 'kills') : mode.wins === 1 ? 'win' : 'wins'
                const extra = [
                  primaryIsKills && mode.wins > 0 ? `${formatNumber(mode.wins)} ${mode.wins === 1 ? 'win' : 'wins'}` : null,
                  mode.deaths > 0 ? `${formatNumber(mode.deaths)} ${mode.deaths === 1 ? 'death' : 'deaths'}` : null,
                  !primaryIsKills && mode.kills > 0 ? `${formatNumber(mode.kills)} ${mode.kills === 1 ? 'kill' : 'kills'}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <li key={mode.id} style={{ '--i': i } as CSSProperties}>
                    <Link className="pp-event-card" to={boardHref(mode.board, season, isLive)}>
                      <div className="pp-event-top">
                        <span>{mode.label}</span>
                        <b>
                          {formatNumber(primary)} <i>{unit}</i>
                        </b>
                      </div>
                      <div className="pp-event-track" aria-hidden="true">
                        <span style={{ width: `${Math.max(8, (mode.score / modeMax) * 100)}%` }} />
                      </div>
                      {extra ? <div className="pp-event-detail">{extra}</div> : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </Reveal>
        </section>
      )}

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Trophy Case</div>
              <div className="section-title">Accolades</div>
            </div>
          </div>
          <AwardGrid
            awards={awards}
            featured={featured}
            emptyNote="No accolades yet — season wins, records, and sprint victories land here."
          />
          {isOwner && awards.length > 0 ? (
            <div className="award-owner">
              <h3 className="award-owner-title">Sort your accolades</h3>
              {note ? <p className="auth-ok">{note}</p> : null}
              <AwardEditor
                awards={awards}
                featuredId={featured?.id ?? null}
                onSave={(order, featuredId) => void onSaveAwards(order, featuredId)}
                busy={busy}
              />
            </div>
          ) : null}
        </Reveal>
      </section>
    </div>
  )
}

export default function PlayerProfilePage() {
  const { name = '' } = useParams()
  const [params] = useSearchParams()
  const seasons = useAsync(getSeasons, 'seasons')
  const currentSeason = seasons.data?.current ?? SEASON.number
  const parsed = Number.parseInt(params.get('season') || '', 10)
  const season = Number.isFinite(parsed) && parsed > 0 ? parsed : currentSeason
  const profile = useAsync(() => getPlayer(name, season), `player-${name}-${season}`)

  usePageMeta(
    profile.data ? `${profile.data.name} | APEX Network` : `${name} | APEX Network`,
    profile.data
      ? `${profile.data.name} — ${formatNumber(profile.data.kills)} kills, ${formatKdr(profile.data.kdr)} KDR on THE APEX.`
      : undefined,
  )

  if (profile.loading) {
    return <ProfileLoading name={name} />
  }

  if (profile.error) {
    return (
      <div className="notfound">
        <div className="code">API</div>
        <p>The live player database could not be reached.</p>
        <Link className="btn btn-gold" to="/players">
          Browse Players
        </Link>
      </div>
    )
  }

  if (!profile.data) {
    return (
      <div className="notfound">
        <div className="code">404</div>
        <p>No player named “{name}” found this season.</p>
        <Link className="btn btn-gold" to="/players">
          Browse Players
        </Link>
      </div>
    )
  }

  return (
    <>
      {seasons.data && (
        <div className="section-inner" style={{ paddingTop: '6.5rem', paddingBottom: 0 }}>
          <SeasonSwitcher current={seasons.data.current} available={seasons.data.available} />
        </div>
      )}
      <ProfileBody p={profile.data} season={season} isLive={season === currentSeason} />
    </>
  )
}
