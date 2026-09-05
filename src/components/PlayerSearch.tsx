import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchPlayers } from '../lib/api'
import { preferredSkinId, rememberSkinUuid } from '../lib/skin'
import type { PlayerSummary } from '../types'
import { SkinImg } from './SkinImg'

const SearchIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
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
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const q = query.trim()
  const searching = q.length > 0 && !searched

  useEffect(() => {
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
          for (const row of r) rememberSkinUuid(row.name, row.uuid)
          setResults(r)
          setSearched(true)
          setActive(r.length ? 0 : -1)
        })
        .catch(() => {
          if (cancelled) return
          setResults([])
          setSearched(true)
          setActive(-1)
        })
    }, 160)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [q])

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

  const clear = () => {
    setQuery('')
    setResults([])
    setSearched(false)
    setActive(-1)
    inputRef.current?.focus()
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
      else if (q) go(q)
    } else if (e.key === 'Escape') {
      if (open) setOpen(false)
      else if (query) clear()
    }
  }

  const isHeader = variant === 'header'
  const showPop = open && q.length > 0

  const field = (
    <>
      <span className="search-icon">
        <SearchIcon />
      </span>
      <input
        ref={inputRef}
        type="search"
        value={query}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={16}
        enterKeyHint="search"
        aria-label="Search players"
        aria-expanded={showPop}
        aria-controls="player-search-results"
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          setSearched(false)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {query ? (
        <button type="button" className="search-clear" onClick={clear} aria-label="Clear search">
          ×
        </button>
      ) : null}
    </>
  )

  return (
    <div ref={rootRef} className={isHeader ? 'hdr-search' : 'search-hero'}>
      {isHeader ? <div className="hdr-search-shell">{field}</div> : <div className="search-hero-shell">{field}</div>}
      {showPop && (
        <div id="player-search-results" className="search-pop" role="listbox">
          {searching && <div className="search-empty">Searching…</div>}
          {!searching &&
            results.map((r, i) => (
              <button
                key={r.name}
                type="button"
                role="option"
                aria-selected={i === active}
                className={`search-row${i === active ? ' is-active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r.name)}
              >
                <SkinImg
                  className="skin-head"
                  id={preferredSkinId(r.uuid, r.name)}
                  kind="face"
                  size={32}
                  alt=""
                  width={28}
                  height={28}
                />
                <span className="search-row-name">{r.name}</span>
              </button>
            ))}
          {searched && results.length === 0 && <div className="search-empty">No players found</div>}
        </div>
      )}
    </div>
  )
}
