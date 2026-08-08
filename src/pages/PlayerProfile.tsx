import { Link, useParams } from 'react-router-dom'
import { AwardGrid } from '../components/Awards'
import { PlayerSearch } from '../components/PlayerSearch'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../components/Seo'
import { getPlayer } from '../lib/api'
import { formatKdr, formatMonthYear, formatNumber, formatPlaytime, skinBodyUrl } from '../lib/format'
import { playerStatLabel } from '../lib/player-stats'
import { useAsync } from '../lib/useAsync'

function formatPercent(value: number): string {
  return `${value.toFixed(value >= 10 ? 1 : 2)}%`
}

export default function PlayerProfilePage() {
  const { name = '' } = useParams()
  const profile = useAsync(() => getPlayer(name), `player-${name}`)

  usePageMeta(
    profile.data ? `${profile.data.name} | THE APEX` : `${name} | THE APEX`,
    profile.data
      ? `${profile.data.name} — ${formatNumber(profile.data.kills)} kills, ${formatKdr(profile.data.kdr)} KDR, best streak ${profile.data.bestStreak} on THE APEX.`
      : undefined,
  )

  if (profile.loading) {
    return (
      <div className="page-hero">
        <div className="section-eyebrow">Player Profile</div>
        <h1>{name}</h1>
        <p className="page-sub">Loading profile…</p>
      </div>
    )
  }

  if (profile.error) {
    return (
      <div className="page-hero">
        <div className="section-eyebrow">Player Profile</div>
        <h1>Stats Unavailable</h1>
        <p className="page-sub">The live player database could not be reached. Try again shortly.</p>
      </div>
    )
  }

  if (!profile.data) {
    return (
      <>
        <div className="page-hero">
          <div className="section-eyebrow">Player Profile</div>
          <h1>Not Found</h1>
          <p className="page-sub">
            No player named “{name}” has stats on THE APEX this season. Names are exact — try searching:
          </p>
          <PlayerSearch variant="hero" placeholder="Search player name…" autoFocus />
        </div>
        <section className="block">
          <div className="section-inner" />
        </section>
      </>
    )
  }

  const p = profile.data
  const modeStats = Object.entries(p.modeStats)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
  const hasExtendedStats =
    p.assists > 0 ||
    p.duels.wins > 0 ||
    p.duels.losses > 0 ||
    p.profile.xp > 0 ||
    p.bounties.current > 0 ||
    p.bounties.totalEarned > 0 ||
    p.bounties.claimed > 0

  return (
    <>
      <div className="page-hero">
        <div className="profile-head">
          <img
            className="profile-skin"
            src={skinBodyUrl(p.name)}
            alt={`${p.name} skin`}
            width="150"
            height="360"
            loading="eager"
          />
          <div className="profile-id">
            <div className="section-eyebrow">Season 3 Profile</div>
            <div className="profile-name">{p.name}</div>
            <div className="profile-tags">
              {p.clan ? (
                <Link className="chip gold" to={`/teams/${encodeURIComponent(p.clan.tag)}`}>
                  {p.clan.name} · {p.clan.role}
                </Link>
              ) : (
                <span className="chip">No Team</span>
              )}
              {p.streak > 1 && <span className="chip gold">On a {p.streak} Killstreak</span>}
              <span className="chip">{formatPlaytime(p.playtimeSeconds)} Playtime</span>
              {p.firstJoin && <span className="chip">Player Since {formatMonthYear(p.firstJoin)}</span>}
            </div>
            <div className="rank-strip">
              {p.ranks.kills && (
                <div className="ranklet">
                  <b>#{p.ranks.kills}</b>
                  <span>Kills</span>
                </div>
              )}
              {p.ranks.killstreaks && (
                <div className="ranklet">
                  <b>#{p.ranks.killstreaks}</b>
                  <span>Streaks</span>
                </div>
              )}
              {p.ranks.votes && (
                <div className="ranklet">
                  <b>#{p.ranks.votes}</b>
                  <span>Votes</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="block">
        <Reveal className="section-inner">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Combat</div>
              <div className="section-title">Season Stats</div>
            </div>
          </div>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Kills</div>
              <div className="stat-value">{formatNumber(p.kills)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Deaths</div>
              <div className="stat-value">{formatNumber(p.deaths)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Assists</div>
              <div className="stat-value">{formatNumber(p.assists)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">KDR</div>
              <div className="stat-value">{formatKdr(p.kdr)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Best Streak</div>
              <div className="stat-value">{p.bestStreak}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Current Streak</div>
              <div className="stat-value">{p.streak}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Target Kills</div>
              <div className="stat-value">{p.targetKills}</div>
              <div className="stat-note">Bounty eliminations</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Votes This Month</div>
              <div className="stat-value">{p.monthlyVotes}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Playtime</div>
              <div className="stat-value">{formatPlaytime(p.playtimeSeconds)}</div>
            </div>
          </div>
        </Reveal>
      </section>

      {hasExtendedStats && (
        <section className="block">
          <Reveal className="section-inner">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Player Data</div>
                <div className="section-title">Progression & Duels</div>
              </div>
            </div>
            <div className="stat-grid">
              <div className="stat-card">
                <div className="stat-label">Duel Wins</div>
                <div className="stat-value">{formatNumber(p.duels.wins)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Duel Losses</div>
                <div className="stat-value">{formatNumber(p.duels.losses)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Duel Win Rate</div>
                <div className="stat-value">{formatPercent(p.duels.winRate)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Profile Level</div>
                <div className="stat-value">{p.profile.level ?? '—'}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Profile XP</div>
                <div className="stat-value">{formatNumber(p.profile.xp)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Current Bounty</div>
                <div className="stat-value">{formatNumber(Math.round(p.bounties.current))}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Bounty Earned</div>
                <div className="stat-value">{formatNumber(Math.round(p.bounties.totalEarned))}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Bounties Claimed</div>
                <div className="stat-value">{formatNumber(p.bounties.claimed)}</div>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {modeStats.length > 0 && (
        <section className="block">
          <Reveal className="section-inner">
            <div className="section-head">
              <div>
                <div className="section-eyebrow">Game Modes</div>
                <div className="section-title">Recorded Stats</div>
              </div>
            </div>
            <div className="stat-grid">
              {modeStats.map(([key, value]) => (
                <div className="stat-card" key={key}>
                  <div className="stat-label">{playerStatLabel(key)}</div>
                  <div className="stat-value">{formatNumber(value)}</div>
                </div>
              ))}
            </div>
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
            awards={p.awards}
            emptyNote="No accolades yet — season wins, records, and sprint victories land here."
          />
        </Reveal>
      </section>
    </>
  )
}
