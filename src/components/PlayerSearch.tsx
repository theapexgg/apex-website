import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchPlayers } from '../lib/api'
import { skinHeadUrl } from '../lib/format'
import type { PlayerSummary } from '../types'

const SearchIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.5" y2="16.5" />
  </svg>
)

interface Props {
  variant: 'header' | 'hero'
  placeholder?: string
  autoFocus?: boolean
}

/** Player lookup with debounced typeahead. Navigates to /players/:name on pick. */
export function PlayerSearch({ variant, placeholder = 'Find player', autoFocus }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PlayerSummary[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [searched, setSearched] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults([])
      setSearched(false)
      return
    }
    let cancelled = false
    const id = window.setTimeout(() => {
      searchPlayers(q)
        .then((r) => {
          if (cancelled) return
          setResults(r)
          setSearched(true)
          setActive(-1)
        })
        .catch(() => {
          if (cancelled) return
          setResults([])
          setSearched(true)
          setActive(-1)
        })
    }, 180)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [query])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const go = (name: string) => {
    setOpen(false)
    setQuery('')
    navigate(`/players/${encodeURIComponent(name)}`)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      const pick = results[active] ?? results[0]
      if (pick) go(pick.name)
      else if (query.trim()) go(query.trim())
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const isHeader = variant === 'header'
  const showPop = open && query.trim().length > 0

  const field = (
    <>
      <span className="search-icon">
        <SearchIcon />
      </span>
      <input
        type="text"
        value={query}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label="Search players"
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
    </>
  )

  return (
    <div ref={rootRef} className={isHeader ? 'hdr-search' : 'search-hero'}>
      {isHeader ? <div className="hdr-search-shell">{field}</div> : field}
      {showPop && (
        <div className="search-pop" role="listbox">
          {results.map((r, i) => (
            <button
              key={r.name}
              type="button"
              role="option"
  
              aria-selected={i === active}
              className={`search-row${i === active ? ' is-active' : ''}`}
              onClick={() => go(r.name)}
            >
              <img className="skin-head" src={skinHeadUrl(r.uuid || r.name)} alt="" width="28" height="28" loading="lazy" />
              {r.name}
            </button>
          ))}
          {searched && results.length === 0 && <div className="search-empty">No players found</div>}
        </div>
      )}
    </div>
  )
}
