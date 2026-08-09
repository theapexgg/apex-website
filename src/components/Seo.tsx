import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { SITE_URL } from '../config'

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

/**
 * Sets document title + description, and mirrors into OG / Twitter tags.
 * Discord/Twitter scrapers still read static index.html (no JS) — keep that
 * file in sync when season copy changes.
 */
export function usePageMeta(title: string, description?: string) {
  const { pathname } = useLocation()

  useEffect(() => {
    document.title = title
    const url = `${SITE_URL}${pathname === '/' ? '/' : pathname}`
    setCanonical(url)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:url', url)
    setMeta('name', 'twitter:title', title)

    if (description) {
      setMeta('name', 'description', description)
      // Keep social cards short even when the Google description is longer.
      const social =
        description === DEFAULT_PAGE_DESCRIPTION ? DEFAULT_SHARE_DESCRIPTION : description
      setMeta('property', 'og:description', social)
      setMeta('name', 'twitter:description', social)
    }
  }, [title, description, pathname])
}

/** Short social-card copy (Discord/X). Google uses the richer meta description in index.html. */
export const DEFAULT_SHARE_DESCRIPTION = 'Competitive KitPvP. Europe.'

/** Home document description — keep aligned with index.html name=description. */
export const DEFAULT_PAGE_DESCRIPTION =
  'THE APEX — competitive Minecraft KitPvP. Europe. Join at play.theapex.gg.'
