import { useEffect, useRef, useState } from 'react'
import type { PlayerObject, SkinViewer } from 'skinview3d'
import {
  cachedSkinUuid,
  capeTextureUrl,
  isMojangUuid,
  isSkinUuid,
  resolveSkinUuid,
  skinTextureCandidates,
} from '../lib/skin'
import { SkinImg } from './SkinImg'

type Variant = 'stage' | 'compact'

type Props = {
  id: string | undefined
  alt?: string
  className?: string
  /** `stage` = profile / throne. `compact` = podium / champion. */
  variant?: Variant
  /** Drag-to-orbit. Defaults on for `stage`. */
  interactive?: boolean
}

type Look = { x: number; y: number; tx: number; ty: number }

function webglOk(): boolean {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function SkinView3D({ id, alt = '', className = '', variant = 'stage', interactive }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const interactiveOn = interactive ?? variant === 'stage'
  const raw = id?.trim() || ''

  useEffect(() => {
    setReady(false)
    setFailed(false)

    const wrapRefEl = wrapRef.current
    const canvasEl = canvasRef.current
    if (!wrapRefEl || !canvasEl || !raw || !webglOk()) {
      if (!raw || !webglOk()) setFailed(true)
      return
    }
    const wrap = wrapRefEl
    const canvas = canvasEl

    let cancelled = false
    let viewer: SkinViewer | null = null
    let io: IntersectionObserver | null = null
    let ro: ResizeObserver | null = null
    const look: Look = { x: 0, y: 0, tx: 0, ty: 0 }
    const reduceMotion = prefersReducedMotion()

    function syncLook(e: PointerEvent) {
      const rect = wrap.getBoundingClientRect()
      if (rect.width < 1 || rect.height < 1) return
      look.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.72
      look.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.38
    }
    function restLook() {
      look.tx = 0
      look.ty = 0
    }

    function sizeFor(): { w: number; h: number } {
      return {
        w: Math.max(1, Math.round(wrap.clientWidth)),
        h: Math.max(1, Math.round(wrap.clientHeight)),
      }
    }

    function waitForSize(): Promise<{ w: number; h: number }> {
      const now = sizeFor()
      if (now.w >= 8 && now.h >= 8) return Promise.resolve(now)
      return new Promise((resolve) => {
        const obs = new ResizeObserver(() => {
          const next = sizeFor()
          if (next.w >= 8 && next.h >= 8) {
            obs.disconnect()
            resolve(next)
          }
        })
        obs.observe(wrap)
        window.setTimeout(() => {
          obs.disconnect()
          resolve(sizeFor())
        }, 1200)
      })
    }

    function applyPaused() {
      if (!viewer || viewer.disposed) return
      const hidden = document.visibilityState === 'hidden'
      viewer.renderPaused = hidden || reduceMotion
    }

    async function boot() {
      const resolvePromise = Promise.resolve(cachedSkinUuid(raw) ?? resolveSkinUuid(raw))

      const { SkinViewer: Viewer, PlayerAnimation } = await import('skinview3d')
      if (cancelled) return

      const { w, h } = await waitForSize()
      if (cancelled) return
      if (w < 8 || h < 8) {
        setFailed(true)
        return
      }

      class ApexIdle extends PlayerAnimation {
        protected animate(player: PlayerObject, _delta: number) {
          const t = this.progress * 2
          look.x += (look.tx - look.x) * 0.12
          look.y += (look.ty - look.y) * 0.12

          const breathe = Math.sin(t * 0.95)
          const sway = Math.sin(t * 0.42)
          const wind = Math.sin(t * 1.2) * 0.13 + Math.sin(t * 2.35) * 0.045

          player.skin.head.rotation.y = sway * 0.2 + look.x
          player.skin.head.rotation.x = Math.sin(t * 0.68) * 0.07 + look.y

          player.skin.body.rotation.y = sway * 0.045
          player.skin.body.rotation.x = breathe * 0.028

          const armZ = Math.PI * 0.02
          player.skin.leftArm.rotation.z = Math.cos(t) * 0.045 + armZ
          player.skin.rightArm.rotation.z = Math.cos(t + Math.PI) * 0.045 - armZ
          player.skin.leftArm.rotation.x = breathe * 0.07
          player.skin.rightArm.rotation.x = breathe * -0.055

          player.skin.leftLeg.rotation.x = Math.sin(t * 0.5) * 0.045
          player.skin.rightLeg.rotation.x = Math.sin(t * 0.5 + Math.PI) * 0.045
          player.skin.leftLeg.rotation.z = sway * 0.02
          player.skin.rightLeg.rotation.z = -sway * 0.02

          player.cape.rotation.x = Math.PI * 0.07 + wind

          if (!interactiveOn) {
            player.rotation.y = 0.4 + Math.sin(t * 0.22) * 0.1
          }
        }
      }

      const idle = new ApexIdle()
      idle.progress = Math.random() * 12
      idle.speed = variant === 'compact' ? 1.1 : 0.92
      idle.paused = reduceMotion

      const dpr = Math.min(window.devicePixelRatio || 1, variant === 'compact' ? 1.5 : 2)

      try {
        viewer = new Viewer({
          canvas,
          width: w,
          height: h,
          pixelRatio: dpr,
          fov: 40,
          zoom: variant === 'compact' ? 0.97 : 0.92,
          enableControls: interactiveOn && !reduceMotion,
          animation: idle,
        })
      } catch {
        setFailed(true)
        return
      }

      if (cancelled) {
        viewer.dispose()
        return
      }

      viewer.globalLight.intensity = 2.7
      viewer.cameraLight.intensity = 0.5
      viewer.controls.enableZoom = false
      viewer.controls.enablePan = false
      viewer.controls.enableRotate = interactiveOn && !reduceMotion
      viewer.controls.enableDamping = interactiveOn && !reduceMotion
      viewer.controls.dampingFactor = 0.08
      viewer.controls.target.set(0, 0, 0)
      viewer.playerObject.rotation.y = 0.4
      // Sit in the slot like the old body PNG — feet on the floor wash, not floating mid-canvas.
      viewer.playerWrapper.position.y = variant === 'compact' ? -3.4 : -1.8
      viewer.zoom = variant === 'compact' ? 0.97 : 0.92
      viewer.fov = 40

      let loaded = false
      const tryTexture = async (id: string) => {
        if (!viewer || viewer.disposed) return false
        for (const url of skinTextureCandidates(id)) {
          try {
            await viewer.loadSkin(url)
            return true
          } catch {
            /* next host */
          }
        }
        return false
      }

      if (raw && !isSkinUuid(raw)) loaded = await tryTexture(raw)
      else if (isMojangUuid(raw)) loaded = await tryTexture(raw)

      const resolved = await resolvePromise
      if (cancelled) {
        viewer.dispose()
        return
      }
      if (resolved && (!loaded || resolved.toLowerCase() !== raw.toLowerCase())) {
        loaded = (await tryTexture(resolved)) || loaded
      }

      if (cancelled) {
        viewer.dispose()
        return
      }

      if (!loaded) {
        viewer.dispose()
        viewer = null
        setFailed(true)
        return
      }

      if (cancelled) {
        viewer.dispose()
        return
      }

      wrap.addEventListener('pointermove', syncLook)
      wrap.addEventListener('pointerleave', restLook)
      wrap.addEventListener('pointercancel', restLook)

      ro = new ResizeObserver(() => {
        if (!viewer || viewer.disposed) return
        const next = sizeFor()
        viewer.setSize(next.w, next.h)
      })
      ro.observe(wrap)

      io = new IntersectionObserver(
        ([entry]) => {
          if (!viewer || viewer.disposed) return
          const hidden = document.visibilityState === 'hidden'
          viewer.renderPaused = hidden || reduceMotion || !entry.isIntersecting
        },
        { threshold: 0.08 },
      )
      io.observe(wrap)

      document.addEventListener('visibilitychange', applyPaused)
      applyPaused()
      setReady(true)

      if (cancelled || !viewer || viewer.disposed || !resolved) return
      try {
        await viewer.loadCape(capeTextureUrl(resolved))
      } catch {
        /* no cape — most players */
      }
    }

    void boot()

    return () => {
      cancelled = true
      wrap.removeEventListener('pointermove', syncLook)
      wrap.removeEventListener('pointerleave', restLook)
      wrap.removeEventListener('pointercancel', restLook)
      document.removeEventListener('visibilitychange', applyPaused)
      io?.disconnect()
      ro?.disconnect()
      viewer?.dispose()
    }
  }, [raw, interactiveOn, variant])

  const classes = [
    'skin3d',
    `skin3d--${variant}`,
    ready ? 'is-ready' : '',
    interactiveOn ? 'is-interactive' : '',
    failed ? 'is-fallback' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={wrapRef}
      className={classes}
      aria-hidden={alt ? undefined : true}
      aria-label={interactiveOn && alt ? `${alt} — drag to turn` : alt || undefined}
    >
      <SkinImg id={raw} kind="body" alt={alt} className="skin3d-fallback" />
      <canvas ref={canvasRef} />
    </div>
  )
}
