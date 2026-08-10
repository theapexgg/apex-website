import { useEffect, useRef } from 'react'

interface Particle {
  x: number
  y: number
  r: number
  speed: number
  drift: number
  alpha: number
  flicker: number
  hot: boolean
}

type EmbersVariant = 'page' | 'logo'
/** rising = classic gold/red sparks; mint = cream / face-gold only (softer) */
type EmbersPalette = 'rising' | 'mint'

/**
 * Ember particle canvas.
 * - page: full-viewport atmosphere
 * - logo: clustered rise behind the header emblem (store parity)
 */
export function Embers({
  variant = 'page',
  palette = 'rising',
  className,
}: {
  variant?: EmbersVariant
  palette?: EmbersPalette
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const isLogo = variant === 'logo'
  const isMint = palette === 'mint'

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    let raf = 0
    let running = true

    const resize = () => {
      const parent = canvas.parentElement
      const w = isLogo
        ? parent?.clientWidth || canvas.clientWidth || window.innerWidth
        : window.innerWidth
      const h = isLogo
        ? parent?.clientHeight || canvas.clientHeight || window.innerHeight
        : window.innerHeight
      canvas.width = Math.max(1, Math.floor(w))
      canvas.height = Math.max(1, Math.floor(h))
    }
    resize()
    window.addEventListener('resize', resize)

    const create = (): Particle => {
      const x = isLogo
        ? canvas.width * (0.5 + (Math.random() - 0.5) * 0.55)
        : Math.random() * canvas.width
      return {
        x,
        y: canvas.height + Math.random() * (isLogo ? 40 : 100),
        r: Math.random() * (isLogo ? 1.9 : 1.6) + (isLogo ? 0.55 : 0.4),
        speed: Math.random() * (isLogo ? 0.7 : 0.55) + (isLogo ? 0.22 : 0.15),
        drift: (Math.random() - 0.5) * (isLogo ? 0.45 : 0.35),
        alpha: Math.random() * (isLogo ? 0.55 : 0.45) + (isLogo ? 0.35 : 0.25),
        flicker: Math.random() * 0.02 + 0.01,
        hot: isMint ? Math.random() < 0.35 : Math.random() < (isLogo ? 0.28 : 0.2),
      }
    }

    const count = isLogo
      ? window.innerWidth < 800
        ? 22
        : 38
      : window.innerWidth < 800
        ? 24
        : 46
    const particles: Particle[] = Array.from({ length: count }, create)

    const draw = () => {
      if (!running) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = 0; i < particles.length; i++) {
        let p = particles[i]
        p.y -= p.speed
        p.x += p.drift
        p.alpha -= p.flicker * 0.03
        if (p.y < -10 || p.alpha <= 0) {
          const n = create()
          n.y = canvas.height + Math.random() * (isLogo ? 30 : 50)
          particles[i] = n
          p = n
        }
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4)
        if (isMint) {
          if (p.hot) {
            grad.addColorStop(0, `rgba(252,230,128,${p.alpha})`)
            grad.addColorStop(1, 'rgba(252,230,128,0)')
          } else {
            grad.addColorStop(0, `rgba(217,153,43,${p.alpha * 0.9})`)
            grad.addColorStop(1, 'rgba(217,153,43,0)')
          }
        } else if (p.hot) {
          grad.addColorStop(0, `rgba(200,60,45,${p.alpha})`)
          grad.addColorStop(1, 'rgba(200,60,45,0)')
        } else {
          grad.addColorStop(0, `rgba(240,180,90,${p.alpha})`)
          grad.addColorStop(1, 'rgba(240,180,90,0)')
        }
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }

    const onVisibility = () => {
      running = document.visibilityState === 'visible'
      if (running) {
        raf = requestAnimationFrame(draw)
      } else {
        cancelAnimationFrame(raf)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    raf = requestAnimationFrame(draw)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [isLogo, isMint])

  return (
    <canvas
      ref={ref}
      className={['embers', isLogo ? 'embers--logo' : null, className].filter(Boolean).join(' ')}
      aria-hidden="true"
    />
  )
}
