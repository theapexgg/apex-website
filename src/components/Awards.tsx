import type { Award } from '../types'

const TIER_NAME: Record<Award['tier'], string> = {
  gold: 'Gold',
  silver: 'Silver',
  bronze: 'Bronze',
}

function TrophyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M6 3h12v2h3v3c0 2.4-1.8 4.4-4.1 4.9A6 6 0 0 1 13 16.9V19h3v2H8v-2h3v-2.1a6 6 0 0 1-3.9-3.99A5 5 0 0 1 3 8V5h3V3zm-1 4v1c0 1.3.8 2.4 2 2.8V7H5zm14 0h-2v3.8c1.2-.4 2-1.5 2-2.8V7z" />
    </svg>
  )
}

/**
 * Trophy case grid shared by player and team profiles. Renders an empty-state
 * panel when there is nothing to show yet.
 */
export function AwardGrid({ awards, emptyNote }: { awards: Award[]; emptyNote: string }) {
  if (awards.length === 0) {
    return (
      <div className="panel">
        <div className="state-note">{emptyNote}</div>
      </div>
    )
  }
  return (
    <div className="award-grid">
      {awards.map((a) => (
        <div className={`award-card award-${a.tier}`} key={a.id}>
          <div className="award-medal" title={`${TIER_NAME[a.tier]} accolade`}>
            <TrophyIcon />
          </div>
          <div className="award-body">
            <div className="award-label">{a.label}</div>
            {a.detail && <div className="award-detail">{a.detail}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}
