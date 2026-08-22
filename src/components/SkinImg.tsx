import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import {
  cachedSkinUuid,
  isSkinUuid,
  resolveSkinUuid,
  skinSrcForUuid,
  type SkinKind,
} from '../lib/skin'

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  /** Mojang UUID preferred; usernames are resolved once then cached. */
  id: string | undefined
  kind?: SkinKind
  /** Face pixel size (snapped by MCStats). Ignored for body/bust. */
  size?: number
}

/**
 * MCStats skin image. Resolves usernames → UUID when needed so team boards
 * (which often only have leader names) still render.
 */
export function SkinImg({ id, kind = 'face', size, alt = '', ...rest }: Props) {
  const raw = id?.trim() || ''
  const immediate = raw ? cachedSkinUuid(raw) || (isSkinUuid(raw) ? raw : '') : ''
  const [uuid, setUuid] = useState(immediate)

  useEffect(() => {
    if (!raw) {
      setUuid('')
      return
    }
    const known = cachedSkinUuid(raw) || (isSkinUuid(raw) ? raw : '')
    if (known) {
      setUuid(known)
      return
    }
    let cancelled = false
    resolveSkinUuid(raw).then((resolved) => {
      if (!cancelled) setUuid(resolved || '')
    })
    return () => {
      cancelled = true
    }
  }, [raw])

  if (!uuid) {
    return <span className="skin-img-pending" aria-hidden="true" />
  }

  return <img src={skinSrcForUuid(kind, uuid, size)} alt={alt} {...rest} />
}
