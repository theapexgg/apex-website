import { useState } from 'react'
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

function AwardCard({ award, featured }: { award: Award; featured?: boolean }) {
  return (
    <div className={`award-card award-${award.tier}${featured ? ' is-featured' : ''}`}>
      <div className="award-medal" title={`${TIER_NAME[award.tier]} accolade`}>
        <TrophyIcon />
      </div>
      <div className="award-body">
        {featured ? <div className="award-featured-label">Highlighted</div> : null}
        <div className="award-label">{award.label}</div>
        {award.detail && <div className="award-detail">{award.detail}</div>}
      </div>
    </div>
  )
}

/**
 * Trophy case grid shared by player and team profiles. Renders an empty-state
 * panel when there is nothing to show yet.
 */
export function AwardGrid({
  awards,
  featured,
  emptyNote,
}: {
  awards: Award[]
  featured?: Award | null
  emptyNote: string
}) {
  const rest = featured ? awards.filter((a) => a.id !== featured.id) : awards
  if (awards.length === 0 && !featured) {
    return (
      <div className="panel">
        <div className="state-note">{emptyNote}</div>
      </div>
    )
  }
  return (
    <div className="award-stack">
      {featured ? <AwardCard award={featured} featured /> : null}
      {rest.length > 0 ? (
        <div className="award-grid">
          {rest.map((a) => (
            <AwardCard key={a.id} award={a} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** Owner controls: reorder + highlight. */
export function AwardEditor({
  awards,
  featuredId,
  onSave,
  busy,
}: {
  awards: Award[]
  featuredId: string | null
  onSave: (order: string[], featuredId: string | null) => void
  busy?: boolean
}) {
  const [order, setOrder] = useState(() => awards.map((a) => a.id))
  const [featured, setFeatured] = useState<string | null>(featuredId)
  const byId = new Map(awards.map((a) => [a.id, a]))

  function move(id: string, dir: -1 | 1) {
    setOrder((prev) => {
      const idx = prev.indexOf(id)
      if (idx < 0) return prev
      const next = idx + dir
      if (next < 0 || next >= prev.length) return prev
      const copy = prev.slice()
      const tmp = copy[idx]!
      copy[idx] = copy[next]!
      copy[next] = tmp
      return copy
    })
  }

  return (
    <div className="award-editor">
      <div className="award-editor-list">
        {order.map((id) => {
          const award = byId.get(id)
          if (!award) return null
          return (
            <div className="award-editor-row" key={id}>
              <span className={`award-editor-tier award-${award.tier}`}>{award.label}</span>
              <div className="award-editor-actions">
                <button type="button" className="btn btn-ghost" onClick={() => move(id, -1)} disabled={busy}>
                  Up
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => move(id, 1)} disabled={busy}>
                  Down
                </button>
                <button
                  type="button"
                  className={`btn btn-ghost${featured === id ? ' is-on' : ''}`}
                  onClick={() => setFeatured(featured === id ? null : id)}
                  disabled={busy}
                >
                  {featured === id ? 'Unpin' : 'Highlight'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
      <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onSave(order, featured)}>
        Save accolades
      </button>
    </div>
  )
}
