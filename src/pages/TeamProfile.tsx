import type { CSSProperties, FormEvent } from 'react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AwardGrid } from '../components/Awards'
import { useAuth } from '../components/AuthProvider'
import { Reveal } from '../components/Reveal'
import { SeasonSwitcher } from '../components/SeasonSwitcher'
import { usePageMeta } from '../components/Seo'
import { SkinImg } from '../components/SkinImg'
import { SEASON } from '../config'
import { getSeasons, getTeam } from '../lib/api'
import { saveTeamPage } from '../lib/auth'
import { displayClanRole, formatKdr, formatMonthYear, formatNumber } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import type { TeamMember, TeamProfile } from '../types'

const ROLE_ORDER: Record<TeamMember['role'], number> = {
  LEADER: 0,
  CAPTAIN: 1,
  MEMBER: 2,
  RECRUIT: 3,
}

function rankTone(rank: number | undefined): 'gold' | 'silver' | 'bronze' | 'iron' {
  if (rank === 1) return 'gold'
  if (rank === 2) return 'silver'
  if (rank === 3) return 'bronze'
  return 'iron'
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

function RosterList({
  members,
  startIndex = 0,
  seasonQs = '',
}: {
  members: TeamMember[]
  startIndex?: number
  seasonQs?: string
}) {
  return (
    <ul className="tp-roster">
      {members.map((m, i) => {
        const isLead = m.role === 'LEADER' || m.role === 'CAPTAIN'
        return (
          <li key={m.name} style={{ '--i': startIndex + i } as CSSProperties}>
            <Link
              className={`tp-roster-row${m.role === 'LEADER' ? ' is-leader' : ''}`}
              to={`/players/${encodeURIComponent(m.name)}${seasonQs}`}
            >
              <SkinImg
                className="skin-head tp-roster-head"
                id={m.uuid || m.name}
                kind="face"
                size={32}
                alt=""
                width={40}
                height={40}
                loading="lazy"
              />
              <div className="tp-roster-id">
                <span className="tp-roster-name">{m.name}</span>
                {m.role === 'LEADER' && <span className="tp-roster-tag">Throne</span>}
                {m.role === 'CAPTAIN' && <span className="tp-roster-tag">Captain</span>}
              </div>
              <span className={`tp-roster-role${isLead ? ' lead' : ''}`}>{displayClanRole(m.role)}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function TeamLoading({ tag }: { tag: string }) {
  return (
    <div className="tp">
      <div className="tp-banner tp-banner-loading">
        <div className="tp-banner-inner">
          <div className="tp-throne">
            <div className="profile-skin-stage pp-skin-skel" />
          </div>
          <div className="tp-identity">
            <div className="section-eyebrow">Team Top</div>
            <div className="tp-name pp-name-skel">{tag || '…'}</div>
            <p className="pp-loading-copy">Loading warband…</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function TeamBody({ t, season, isLive }: { t: TeamProfile; season: number; isLive: boolean }) {
  const { me } = useAuth()
  const seasonQs = !isLive ? `?season=${season}` : ''
  const kdr = t.deaths === 0 ? t.kills : t.kills / t.deaths
  const leader = t.members.find((m) => m.role === 'LEADER') ?? t.members[0] ?? null
  const roster = t.members.slice().sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role])
  const command = roster.filter((m) => m.role === 'LEADER' || m.role === 'CAPTAIN')
  const squad = roster.filter((m) => m.role !== 'LEADER' && m.role !== 'CAPTAIN')
  const fillPct = t.maxMembers > 0 ? Math.round((t.members.length / t.maxMembers) * 100) : 0
  const tone = rankTone(t.rank)
  const avgKills = t.members.length ? Math.round(t.kills / t.members.length) : 0
  const fightTotal = t.kills + t.deaths
  const killShare = fightTotal > 0 ? Math.round((t.kills / fightTotal) * 100) : 50
  const isLeader = Boolean(me?.leaderOfTag && me.leaderOfTag.toLowerCase() === t.tag.toLowerCase())
  const [page, setPage] = useState(t.page || {})
  const [featured, setFeatured] = useState(t.featuredAward ?? null)
  const [motdDraft, setMotdDraft] = useState(t.page?.motd || '')
  const [bgDraft, setBgDraft] = useState(t.page?.backgroundUrl || '')
  const [featuredDraft, setFeaturedDraft] = useState(t.page?.featuredAwardId || '')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  async function onSavePage(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setNote(null)
    try {
      await saveTeamPage(t.tag, {
        motd: motdDraft.trim() || null,
        backgroundUrl: bgDraft.trim() || null,
        featuredAwardId: featuredDraft.trim() || null,
      })
      const nextFeatured = t.awards.find((a) => a.id === featuredDraft) || null
      setPage({
        motd: motdDraft.trim() || undefined,
        backgroundUrl: bgDraft.trim() || undefined,
        featuredAwardId: featuredDraft.trim() || undefined,
      })
      setFeatured(nextFeatured)
      setNote('Team page saved.')
    } catch {
      setNote('Could not save team page. Check URL allowlist and leader status.')
    } finally {
      setBusy(false)
    }
  }

  const bannerStyle = page.backgroundUrl
    ? ({ backgroundImage: `linear-gradient(180deg, rgba(8,8,10,0.55), rgba(8,8,10,0.92)), url(${page.backgroundUrl})` } as CSSProperties)
    : undefined

  return (
    <div className={`tp tone-${tone}`}>
      <section className="tp-banner" style={bannerStyle}>
        <div className="tp-banner-inner">
          {leader ? (
            <div className={`tp-throne tone-${tone}`}>
              <div className="profile-skin-stage">
                <SkinImg
                  className="profile-skin"
                  id={leader.uuid || leader.name}
                  kind="body"
                  alt=""
                  width={224}
                  height={362}
                  loading="eager"
                />
              </div>
              <div className="tp-throne-caption">
                <span>Led by</span>
                <Link to={`/players/${encodeURIComponent(leader.name)}${seasonQs}`}>{leader.name}</Link>
              </div>
            </div>
          ) : (
            <div className="tp-throne">
              <div className="profile-skin-stage pp-skin-skel" aria-hidden="true" />
            </div>
          )}

          <div className="tp-identity">
            <div className="tp-kicker">
              <span className="section-eyebrow">
                Season {season} · Team Top{isLive ? '' : ' Archive'}
              </span>
              {t.founded && <span className="tp-founded">Founded {formatMonthYear(t.founded)}</span>}
            </div>

            <div className="tp-title-copy">
              <h1 className="tp-name">{t.name}</h1>
              {t.tag && t.tag !== t.name && <div className="tp-tag">[{t.tag}]</div>}
            </div>

            {page.motd ? <p className="tp-motd">{page.motd}</p> : null}

            <div className={`tp-pillars tone-${tone}`} aria-label="Standing and points">
              {t.rank != null ? (
                <Link className="tp-pillar standing" to="/leaderboards" title="Open Team Top">
                  <span className="tp-pillar-label">Standing</span>
                  <span className="tp-pillar-value">#{t.rank}</span>
                  <span className="tp-pillar-note">Team Top</span>
                </Link>
              ) : (
                <div className="tp-pillar standing">
                  <span className="tp-pillar-label">Standing</span>
                  <span className="tp-pillar-value">—</span>
                  <span className="tp-pillar-note">Unranked</span>
                </div>
              )}
              <div className="tp-pillar points">
                <span className="tp-pillar-label">Season points</span>
                <span className="tp-pillar-value">{formatNumber(t.points)}</span>
                <span className="tp-pillar-note">Live ladder</span>
              </div>
            </div>

            <div className="tp-pulse" aria-label="War summary">
              <div>
                <b>{formatNumber(t.kills)}</b>
                <span>Kills</span>
              </div>
              <div>
                <b>{formatKdr(kdr)}</b>
                <span>KDR</span>
              </div>
              <div>
                <b>{t.kothWins}</b>
                <span>KoTH</span>
              </div>
              <div>
                <b>
                  {t.members.length}
                  <i>/{t.maxMembers}</i>
                </b>
                <span>Roster</span>
              </div>
            </div>

            {roster.length > 0 && (
              <div className="tp-squad">
                <div className="tp-stack" aria-label="Roster faces">
                  {roster.slice(0, 8).map((m, i) => (
                    <Link
                      key={m.name}
                      className={`tp-stack-face${m.role === 'LEADER' ? ' lead' : ''}`}
                      to={`/players/${encodeURIComponent(m.name)}${seasonQs}`}
                      title={`${m.name} · ${displayClanRole(m.role)}`}
                      style={{ zIndex: 8 - i } as CSSProperties}
                    >
                      <SkinImg
                        id={m.uuid || m.name}
                        kind="face"
                        size={64}
                        alt=""
                        width={48}
                        height={48}
                        loading="lazy"
                      />
                    </Link>
                  ))}
                </div>
                <div className="tp-squad-side">
                  <div className="tp-fill" aria-hidden="true">
                    <span style={{ width: `${Math.max(6, fillPct)}%` }} />
                  </div>
                  <div className="tp-squad-meta">
                    {fillPct}% full · {t.members.length} fighting
                    {roster.length > 8 ? ` · +${roster.length - 8} more` : ''}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Dynasty</div>
              <div className="section-title">Season Path</div>
            </div>
            <p className="tp-section-aside">
              {isLive
                ? 'Live standing now — sealed seasons land here after reset.'
                : 'Archived season sealed at reset — full roster and points preserved.'}
            </p>
          </div>

          <div className="tp-path" role="list">
            <div className={`tp-path-node ${isLive ? 'is-live' : 'is-archive'}`} role="listitem">
              <div className="tp-path-rail" aria-hidden="true">
                <span className="tp-path-dot" />
              </div>
              <div className="tp-path-mark">S{season}</div>
              <div className="tp-path-body">
                <div className="tp-path-title">
                  Season {season}
                  <span className="tp-live-dot">{isLive ? 'Live' : 'Archive'}</span>
                </div>
                <div className="tp-path-detail">
                  {t.rank != null ? `Team Top #${t.rank}` : 'Unranked'} · {formatNumber(t.points)} pts
                  {t.kothWins > 0 ? ` · ${t.kothWins} KoTH` : ''}
                </div>
                <div className="tp-path-chips">
                  <span>{formatNumber(t.kills)} kills</span>
                  <span>{formatKdr(kdr)} KDR</span>
                  <span>
                    {t.members.length}/{t.maxMembers} roster
                  </span>
                </div>
              </div>
            </div>

            {isLive && (
              <div className="tp-path-node is-next" role="listitem">
                <div className="tp-path-rail" aria-hidden="true">
                  <span className="tp-path-dot" />
                </div>
                <div className="tp-path-mark">S{season + 1}</div>
                <div className="tp-path-body">
                  <div className="tp-path-title">Season {season + 1}</div>
                  <div className="tp-path-detail">
                    Next map after reset — fresh roster, rank, and points.
                  </div>
                </div>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">War Record</div>
              <div className="section-title">Season {season}</div>
            </div>
            <Link className="tp-text-link" to={`/leaderboards${seasonQs}`}>
              Team Top →
            </Link>
          </div>

          <div className="tp-pressure" aria-label="Kill pressure">
            <div className="tp-pressure-top">
              <span>Kill pressure</span>
              <b>
                {formatNumber(t.kills)} <i>/</i> {formatNumber(t.deaths)}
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

          <div className="pp-rails">
            <MetricRail label="Points" value={formatNumber(t.points)} accent />
            <MetricRail label="Rank" value={t.rank != null ? `#${t.rank}` : '—'} accent={t.rank === 1} />
            <MetricRail label="Kills" value={formatNumber(t.kills)} />
            <MetricRail label="Deaths" value={formatNumber(t.deaths)} />
            <MetricRail label="Team KDR" value={formatKdr(kdr)} accent />
            <MetricRail label="KoTH Wins" value={String(t.kothWins)} note="Objectives held" />
            <MetricRail label="Roster" value={`${t.members.length}/${t.maxMembers}`} note={`${fillPct}% full`} />
            <MetricRail label="Avg Kills" value={formatNumber(avgKills)} note="Per member" />
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Warband</div>
              <div className="section-title">Roster</div>
            </div>
            <p className="tp-section-aside">
              {command.length} command · {squad.length} squad
            </p>
          </div>
          {roster.length === 0 ? (
            <p className="tp-empty">Roster not public yet.</p>
          ) : (
            <div className="tp-roster-split">
              {command.length > 0 && (
                <div className="tp-roster-col">
                  <div className="tp-roster-label">Command</div>
                  <RosterList members={command} seasonQs={seasonQs} />
                </div>
              )}
              <div className="tp-roster-col">
                <div className="tp-roster-label">{command.length > 0 ? 'Squad' : 'Members'}</div>
                {squad.length > 0 || command.length === 0 ? (
                  <RosterList members={command.length > 0 ? squad : roster} startIndex={command.length} seasonQs={seasonQs} />
                ) : (
                  <p className="tp-empty">Open slots — members land here.</p>
                )}
              </div>
            </div>
          )}
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Legacy</div>
              <div className="section-title">Accolades</div>
            </div>
          </div>
          <AwardGrid
            awards={t.awards}
            featured={featured}
            emptyNote="No crowns yet — map wins and weekly sprint victories land here."
          />
          {isLeader ? (
            <form className="tp-leader-edit" onSubmit={(e) => void onSavePage(e)}>
              <h3 className="award-owner-title">Leader page settings</h3>
              {note ? <p className="auth-ok">{note}</p> : null}
              <label>
                MOTD / description
                <textarea value={motdDraft} onChange={(e) => setMotdDraft(e.target.value)} maxLength={280} rows={3} />
              </label>
              <label>
                Background image URL
                <input
                  value={bgDraft}
                  onChange={(e) => setBgDraft(e.target.value)}
                  placeholder="https://cdn.theapex.gg/…"
                  maxLength={512}
                />
              </label>
              <label>
                Highlighted accolade
                <select value={featuredDraft} onChange={(e) => setFeaturedDraft(e.target.value)}>
                  <option value="">None</option>
                  {t.awards.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Save team page
              </button>
            </form>
          ) : null}
        </Reveal>
      </section>
    </div>
  )
}

export default function TeamProfilePage() {
  const { tag = '' } = useParams()
  const [params] = useSearchParams()
  const seasons = useAsync(getSeasons, 'seasons')
  const currentSeason = seasons.data?.current ?? SEASON.number
  const parsed = Number.parseInt(params.get('season') || '', 10)
  const season = Number.isFinite(parsed) && parsed > 0 ? parsed : currentSeason
  const team = useAsync(() => getTeam(tag, season), `team-${tag}-${season}`)

  usePageMeta(
    team.data ? `Team ${team.data.name} | APEX Network` : `Team ${tag} | APEX Network`,
    team.data
      ? `Team ${team.data.name} — rank #${team.data.rank}, ${formatNumber(team.data.points)} points on THE APEX.`
      : undefined,
  )

  if (team.loading) {
    return <TeamLoading tag={tag} />
  }

  if (team.error) {
    return (
      <div className="notfound">
        <div className="code">API</div>
        <p>The live team database could not be reached.</p>
        <Link className="btn btn-gold" to="/leaderboards">
          View Leaderboards
        </Link>
      </div>
    )
  }

  if (!team.data) {
    return (
      <div className="notfound">
        <div className="code">404</div>
        <p>No team with tag “{tag}” is ranked this season.</p>
        <Link className="btn btn-gold" to="/leaderboards">
          View Team Top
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
      <TeamBody t={team.data} season={season} isLive={season === currentSeason} />
    </>
  )
}
