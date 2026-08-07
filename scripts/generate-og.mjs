/**
 * Renders public/og.png (1200x630) from an SVG using the real brand fonts.
 * Run: node scripts/generate-og.mjs   (re-run whenever season copy changes)
 */
import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const logo = readFileSync(join(root, 'public/logo.png')).toString('base64')

const svg = `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f4cf78"/>
      <stop offset="1" stop-color="#c99a3f"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.1" r="1">
      <stop offset="0" stop-color="#c99a3f" stop-opacity="0.22"/>
      <stop offset="0.55" stop-color="#c99a3f" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#c99a3f" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="#020201"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Frame lines -->
  <rect x="0" y="0" width="1200" height="4" fill="url(#gold)"/>
  <rect x="0" y="626" width="1200" height="4" fill="url(#gold)"/>

  <!-- Emblem -->
  <image href="data:image/png;base64,${logo}" x="510" y="58" width="180" height="180"/>

  <!-- Brand -->
  <text x="600" y="408" text-anchor="middle" font-family="Bebas Neue"
        font-size="140" letter-spacing="10" fill="url(#gold)">THE APEX</text>

  <!-- Eyebrow -->
  <text x="600" y="462" text-anchor="middle" font-family="Oswald" font-weight="600"
        font-size="22" letter-spacing="12" fill="#84806f">COMPETITIVE KITPVP — EUROPE</text>

  <!-- Divider -->
  <rect x="480" y="494" width="240" height="2" fill="#c99a3f" opacity="0.45"/>

  <!-- Season + IP -->
  <text x="600" y="548" text-anchor="middle" font-family="Oswald" font-weight="500"
        font-size="27" letter-spacing="6" fill="#eae4d6">SEASON 3 — $1,200 PRIZE POOL</text>
  <text x="600" y="596" text-anchor="middle" font-family="Oswald" font-weight="600"
        font-size="30" letter-spacing="6" fill="#c99a3f">PLAY.THEAPEX.GG</text>
</svg>
`

const resvg = new Resvg(svg, {
  fitTo: { mode: 'width', value: 1200 },
  font: {
    fontFiles: [
      join(root, 'scripts/fonts/BebasNeue.ttf'),
      join(root, 'scripts/fonts/Oswald-500.ttf'),
      join(root, 'scripts/fonts/Oswald-600.ttf'),
    ],
    loadSystemFonts: false,
  },
})

const out = join(root, 'public/og.png')
writeFileSync(out, resvg.render().asPng())
console.log(`Wrote ${out}`)
