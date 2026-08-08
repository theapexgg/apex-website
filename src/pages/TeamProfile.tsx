import { Link, useParams } from 'react-router-dom'
import { AwardGrid } from '../components/Awards'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { getTeam } from '../lib/api'
import { formatKdr, formatMonthYear, formatNumber, skinHeadUrl } from '../lib/format'
import { useAsync } from '../lib/useAsync'

export default function TeamProfilePage() {
  const { tag = '' } = useParams()
  const team = useAsync(() => getTeam(tag), `team-${tag}`)

  usePageMeta(
    team.data ? `Team ${team.data.name} | THE APEX` : `Team ${tag} | THE APEX`,
    team.data ? `Team ${team.data.name} — rank #${team.data.rank}, ${formatNumber(team.data.points)} points on THE APEX.` : undefined,
  )

  if (team.loading) {
    return (
      <div className="page-hero">
        <div className="section-eyebrow">Team Profile</div>
        <h1>{tag}</h1>
        <p className="page-sub">Loading team…</p>
      </div>
    )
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

  const t = team.data

  return (
    <>
      <div className="page-hero">
        <div className="section-eyebrow">Team Profile</div>
        <h1>{t.name}</h1>
        <div className="profile-tags">
          {t.rank && <span className="chip gold">Team Top #{t.rank}</span>}
          <span className="chip">
            {t.members.length}/{t.maxMembers} Members
          </span>
          <span className="chip">{t.kothWins} KoTH Wins</span>
          {t.founded && <span className="chip">Founded {formatMonthYear(t.founded)}</span>}
        </div>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Season 3</div>
              <div className="section-title">Team Stats</div>
            </div>
          </div>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Points</div>
              <div className="stat-value">{formatNumber(t.points)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Kills</div>
              <div className="stat-value">{formatNumber(t.kills)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Deaths</div>
              <div className="stat-value">{formatNumber(t.deaths)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Team KDR</div>
              <div className="stat-value">{formatKdr(t.deaths === 0 ? t.kills : t.kills / t.deaths)}</div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Roster</div>
              <div className="section-title">Members</div>
            </div>
          </div>
          {t.members.length === 0 ? (
            <div className="panel">
              <div className="state-note">Roster not public yet</div>
            </div>
          ) : (
            <div className="roster">
              {t.members.map((m) => (
                <Link className="roster-row" to={`/players/${encodeURIComponent(m.name)}`} key={m.name}>
                  <img className="skin-head" src={skinHeadUrl(m.name)} alt="" width="28" height="28" loading="lazy" />
                  <span className="roster-name">{m.name}</span>
                  <span className={`roster-role${m.role !== 'MEMBER' ? ' lead' : ''}`}>{m.role}</span>
                </Link>
              ))}
            </div>
          )}
        </Reveal>
      </section>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Trophy Case</div>
              <div className="section-title">Accolades</div>
            </div>
          </div>
          <AwardGrid
            awards={t.awards}
            emptyNote="No accolades yet — map wins and weekly sprint victories land here."
          />
        </Reveal>
      </section>
    </>
  )
}
