import { useEffect, useId, useState } from 'react'
import type { PlayerProfile } from '../types'

type Axis = {
  label: string
  /** 0–1 */
  value: number
  detail: string
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n))
}

/** Soft log curve so elite outliers don't pin every axis to the rim. */
function fromAbs(value: number, softCap: number): number {
  if (value <= 0 || softCap <= 0) return 0
  return clamp01(Math.log10(1 + value) / Math.log10(1 + softCap))
}

/** Ladder rank → shape strength (#1 strong, deep ranks taper). */
function fromRank(rank: number | undefined, absolute: number, softCap: number): number {
  if (rank && rank > 0) {
    const ranked = clamp01(1 - Math.log10(rank) / Math.log10(80))
    return Math.max(ranked, fromAbs(absolute, softCap) * 0.35)
  }
  return fromAbs(absolute, softCap)
}

function buildAxes(p: PlayerProfile): Axis[] {
  return [
    {
      label: 'Kills',
      value: fromRank(p.ranks.kills, p.kills, 350),
      detail: String(p.kills),
    },
    {
      label: 'Deaths',
      value: fromAbs(p.deaths, 80),
      detail: String(p.deaths),
    },
    {
      label: 'Assists',
      value: fromRank(p.ranks.assists, p.assists, 200),
      detail: String(p.assists),
    },
    {
      label: 'KDR',
      value: fromAbs(p.kdr, 12),
      detail: p.kdr.toFixed(p.kdr >= 10 ? 1 : 2),
    },
    {
      label: 'Best',
      value: fromRank(p.ranks.killstreaks, p.bestStreak, 50),
      detail: String(p.bestStreak),
    },
    {
      label: 'Live',
      value: fromAbs(p.streak, 25),
      detail: String(p.streak),
    },
  ]
}

function polar(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  }
}

export function PlayerCombatChart({ player, animate = true }: { player: PlayerProfile; animate?: boolean }) {
  const axes = buildAxes(player)
  const uid = useId().replace(/:/g, '')
  const [drawn, setDrawn] = useState(!animate)

  useEffect(() => {
    if (!animate) {
      setDrawn(true)
      return
    }
    setDrawn(false)
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setDrawn(true))
    })
    return () => cancelAnimationFrame(id)
  }, [animate, player.name])

  const size = 300
  const cx = size / 2
  const cy = size / 2
  const maxR = 100
  const n = axes.length
  const start = -Math.PI / 2

  const rings = [0.25, 0.5, 0.75, 1]
  const gridPolys = rings.map((t) =>
    axes
      .map((_, i) => {
        const a = start + (i * 2 * Math.PI) / n
        const p = polar(cx, cy, maxR * t, a)
        return `${p.x},${p.y}`
      })
      .join(' '),
  )

  const valuePts = axes.map((axis, i) => {
    const a = start + (i * 2 * Math.PI) / n
    return polar(cx, cy, maxR * Math.max(0.04, axis.value), a)
  })
  const valuePoly = valuePts.map((p) => `${p.x},${p.y}`).join(' ')

  const labelPts = axes.map((axis, i) => {
    const a = start + (i * 2 * Math.PI) / n
    const p = polar(cx, cy, maxR + 32, a)
    return { ...p, ...axis }
  })

  return (
    <div className={`pp-chart${drawn ? ' is-drawn' : ''}`} aria-label="">
      <div className="pp-chart-head">
        <div className="pp-chart-eyebrow"></div>
      </div>
      <svg className="pp-chart-svg" viewBox={`0 0 ${size} ${size}`} role="img" aria-hidden="true">
        <defs>
          <radialGradient id={`pp-fill-${uid}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="rgba(244, 207, 120, 0.42)" />
            <stop offset="55%" stopColor="rgba(201, 154, 63, 0.16)" />
            <stop offset="100%" stopColor="rgba(201, 154, 63, 0)" />
          </radialGradient>
          <filter id={`pp-glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle className="pp-chart-disc" cx={cx} cy={cy} r={maxR} />

        {gridPolys.map((pts, i) => (
          <polygon key={i} className={`pp-chart-ring${i === rings.length - 1 ? ' outer' : ''}`} points={pts} />
        ))}

        {axes.map((_, i) => {
          const a = start + (i * 2 * Math.PI) / n
          const p = polar(cx, cy, maxR, a)
          return <line key={i} className="pp-chart-spoke" x1={cx} y1={cy} x2={p.x} y2={p.y} />
        })}

        <polygon
          className="pp-chart-area"
          points={valuePoly}
          fill={`url(#pp-fill-${uid})`}
          filter={`url(#pp-glow-${uid})`}
        />
        <polygon className="pp-chart-outline" points={valuePoly} pathLength={1} />

        {valuePts.map((p, i) => (
          <circle key={i} className="pp-chart-dot" cx={p.x} cy={p.y} r="3.25" />
        ))}

        {labelPts.map((p) => (
          <text
            key={p.label}
            className="pp-chart-label"
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            <tspan x={p.x} dy="-0.4em" className="pp-chart-label-name">
              {p.label}
            </tspan>
            <tspan x={p.x} dy="1.3em" className="pp-chart-label-val">
              {p.detail}
            </tspan>
          </text>
        ))}
      </svg>
    </div>
  )
}

/** Lightweight placeholder while the profile loads. */
export function PlayerCombatChartSkeleton() {
  return (
    <div className="pp-chart pp-chart-skel" aria-hidden="true">
      <div className="pp-chart-head">
        <div className="pp-chart-eyebrow"></div>
      </div>
      <div className="pp-chart-skel-ring" />
      <div className="pp-chart-skel-ring r2" />
      <div className="pp-chart-skel-ring r3" />
    </div>
  )
}
