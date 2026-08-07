import { useEffect, useRef } from 'react'

interface Particle {
  x: number
  y: number
  r: number
  speed: number
  drift: number
  alpha: number
  flicker: number
  red: boolean
}

/** Full-viewport ember particle canvas. Honors prefers-reduced-motion and pauses when the tab is hidden. */
export function Embers() {
  const ref = useRef<HTMLCanvasElement>(null)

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
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const create = (): Particle => ({
      x: Math.random() * canvas.width,
      y: canvas.height + Math.random() * 100,
      r: Math.random() * 1.6 + 0.4,
      speed: Math.random() * 0.55 + 0.15,
      drift: (Math.random() - 0.5) * 0.35,
      alpha: Math.random() * 0.45 + 0.25,
      flicker: Math.random() * 0.02 + 0.01,
      red: Math.random() < 0.2,
    })

    const particles: Particle[] = Array.from({ length: 50 }, create)

    const draw = () => {
      if (!running) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const p of particles) {
        p.y -= p.speed
        p.x += p.drift
        p.alpha -= p.flicker * 0.03
        if (p.y < -10 || p.alpha <= 0) {
          Object.assign(p, create())
          p.y = canvas.height + Math.random() * 50
        }
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4)
        if (p.red) {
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
  }, [])

  return <canvas ref={ref} className="embers" aria-hidden="true" />
}
