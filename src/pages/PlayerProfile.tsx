import type { CSSProperties } from 'react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AwardEditor, AwardGrid } from '../components/Awards'
import { useAuth } from '../components/AuthProvider'
import { PlayerCombatChart, PlayerCombatChartSkeleton } from '../components/PlayerCombatChart'
import { Reveal } from '../components/Reveal'
import { SeasonSwitcher } from '../components/SeasonSwitcher'
import { usePageMeta } from '../components/Seo'
import { SEASON } from '../config'
import { findStaff } from '../data/staff'
import { getPlayer, getSeasons } from '../lib/api'
import { saveAwardPrefs } from '../lib/auth'
import { displayClanRole, formatKdr, formatMonthYear, formatNumber, formatPlaytime, formatTimeAgo, skinBodyUrl } from '../lib/format'
import { buildModeBreakdown, type ModeBreakdown } from '../lib/player-stats'
import { useAsync } from '../lib/useAsync'
import type { PlayerProfile } from '../types'

function formatPercent(value: number): string {
  return `${value.toFixed(value >= 10 ? 1 : 2)}%`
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

function MetricRail({
  label,
  value,
  note,
  accent,
}: {
  label: string
  value: string
  note?: string
  accent?: boolean
}) {
  return (
    <div className={`pp-rail${accent ? ' accent' : ''}`}>
      <div className="pp-rail-label">{label}</div>
      <div className="pp-rail-value">{value}</div>
      {note ? <div className="pp-rail-note">{note}</div> : null}
    </div>
  )
}

function ModeBars({ modes }: { modes: ModeBreakdown[] }) {
  const max = Math.max(...modes.map((m) => m.score), 1)
  return (
    <ul className="pp-mode-list">
      {modes.map((mode, i) => (
        <li key={mode.id} className="pp-mode-row" style={{ '--i': i } as CSSProperties}>
          <div className="pp-mode-meta">
            <span>{mode.label}</span>
            <b>{mode.detail}</b>
          </div>
          <div className="pp-mode-track" aria-hidden="true">
            <span className="pp-mode-fill" style={{ width: `${Math.max(6, (mode.score / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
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

  const hasExtended =
    p.duels.wins > 0 ||
    p.duels.losses > 0 ||
    p.profile.xp > 0 ||
    p.bounties.current > 0 ||
    p.bounties.totalEarned > 0 ||
    p.bounties.claimed > 0

  const ranks = (
    [
      p.ranks.kills && { n: p.ranks.kills, label: 'Kills' },
      p.ranks.killstreaks && { n: p.ranks.killstreaks, label: 'Streaks' },
      p.ranks.votes && { n: p.ranks.votes, label: 'Votes' },
      p.ranks.assists && { n: p.ranks.assists, label: 'Assists' },
      p.ranks.duels && { n: p.ranks.duels, label: 'Duels' },
    ] as const
  ).filter(Boolean) as { n: number; label: string }[]

  return (
    <div className="pp">
      <section className="pp-preview">
        <div className="pp-preview-main">
          <div className="profile-skin-stage">
            <img
              className="profile-skin"
              src={skinBodyUrl(p.uuid || p.name, 180)}
              alt=""
              width="180"
              height="432"
              loading="eager"
            />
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
                  <div className="pp-rank" key={r.label}>
                    <b>#{r.n}</b>
                    <span>{r.label}</span>
                  </div>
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
          </div>
          <div className="pp-rails accent">
            <MetricRail label="Kills" value={formatNumber(p.kills)} accent />
            <MetricRail label="Deaths" value={formatNumber(p.deaths)} />
            <MetricRail label="Assists" value={formatNumber(p.assists)} />
            <MetricRail label="KDR" value={formatKdr(p.kdr)} accent />
            <MetricRail label="Best Streak" value={String(p.bestStreak)} />
            <MetricRail label="Current Streak" value={String(p.streak)} />
            <MetricRail label="Target Kills" value={String(p.targetKills)} note="Bounty eliminations" />
            <MetricRail label="Votes" value={String(p.monthlyVotes)} note="This month" />
          </div>
        </Reveal>
      </section>

      {hasExtended && (
        <section className="block">
          <Reveal className="section-inner">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Player Data</div>
                <div className="section-title">Progression & Duels</div>
              </div>
            </div>
            <div className="pp-rails pp-rails-tight">
              <MetricRail label="Duel Wins" value={formatNumber(p.duels.wins)} />
              <MetricRail label="Duel Losses" value={formatNumber(p.duels.losses)} />
              <MetricRail label="Duel Win Rate" value={formatPercent(p.duels.winRate)} accent />
              <MetricRail label="Level" value={p.profile.level != null ? String(p.profile.level) : '—'} />
              <MetricRail label="XP" value={formatNumber(p.profile.xp)} />
              <MetricRail label="Current Bounty" value={formatNumber(Math.round(p.bounties.current))} />
              <MetricRail label="Bounty Earned" value={formatNumber(Math.round(p.bounties.totalEarned))} />
              <MetricRail label="Bounties Claimed" value={formatNumber(p.bounties.claimed)} />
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
            </div>
            <ModeBars modes={modes} />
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
