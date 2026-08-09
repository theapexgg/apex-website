import { Link, useSearchParams } from 'react-router-dom'

export function SeasonSwitcher({
  current,
  available,
}: {
  current: number
  available: number[]
}) {
  const [params] = useSearchParams()
  const selected = Number.parseInt(params.get('season') || String(current), 10)
  const seasons = available.length > 0 ? available : [current]

  return (
    <div className="season-switch" role="navigation" aria-label="Season">
      {seasons.map((n) => {
        const active = n === selected || (Number.isNaN(selected) && n === current)
        const next = new URLSearchParams(params)
        if (n === current) next.delete('season')
        else next.set('season', String(n))
        const qs = next.toString()
        return (
          <Link
            key={n}
            className={`season-chip${active ? ' active' : ''}${n === current ? ' live' : ''}`}
            to={{ search: qs ? `?${qs}` : '' }}
            replace
          >
            S{n}
            {n === current ? <span>Live</span> : null}
          </Link>
        )
      })}
    </div>
  )
}
