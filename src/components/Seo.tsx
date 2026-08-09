import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { SITE_URL } from '../config'

const OG_IMAGE = `${SITE_URL}/og.jpg`
const JSON_LD_ID = 'apex-page-jsonld'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function setCanonical(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = href
}

function setJsonLd(data: Record<string, unknown> | null) {
  const existing = document.getElementById(JSON_LD_ID)
  if (!data) {
    existing?.remove()
    return
  }
  const el = existing ?? document.createElement('script')
  el.id = JSON_LD_ID
  el.setAttribute('type', 'application/ld+json')
  el.textContent = JSON.stringify(data)
  if (!existing) document.head.appendChild(el)
}

export type PageMetaOptions = {
  /** Defaults to index,follow. Pass e.g. "noindex, follow" for 404s. */
  robots?: string
  /** Page-level JSON-LD (Article, BreadcrumbList, etc.). Cleared when omitted. */
  jsonLd?: Record<string, unknown> | null
}

/**
 * Sets document title + description, and mirrors into OG / Twitter tags.
 * Discord/Twitter scrapers still read static index.html (no JS) — keep that
 * file in sync when season copy changes.
 */
export function usePageMeta(title: string, description?: string, options?: PageMetaOptions) {
  const { pathname } = useLocation()
  const robots = options?.robots
  const jsonLdKey = options?.jsonLd ? JSON.stringify(options.jsonLd) : ''

  useEffect(() => {
    document.title = title
    const url = `${SITE_URL}${pathname === '/' ? '/' : pathname}`
    setCanonical(url)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', OG_IMAGE)
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:image', OG_IMAGE)
    setMeta(
      'name',
      'robots',
      robots ?? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    )

    if (description) {
      setMeta('name', 'description', description)
      // Keep social cards short even when the Google description is longer.
      const social =
        description === DEFAULT_PAGE_DESCRIPTION ? DEFAULT_SHARE_DESCRIPTION : description
      setMeta('property', 'og:description', social)
      setMeta('name', 'twitter:description', social)
    }

    setJsonLd(jsonLdKey ? (JSON.parse(jsonLdKey) as Record<string, unknown>) : null)

    return () => {
      // Drop page-level JSON-LD when leaving so it does not leak onto the next route.
      setJsonLd(null)
    }
  }, [title, description, pathname, robots, jsonLdKey])
}

/** Short social-card copy (Discord/X). Keep aligned with index.html og/twitter description. */
export const DEFAULT_SHARE_DESCRIPTION = 'Competitive KitPvP. Europe.'

/** Home document description — keep aligned with index.html name=description. */
export const DEFAULT_PAGE_DESCRIPTION = 'APEX Network — competitive KitPvP. Europe.'
