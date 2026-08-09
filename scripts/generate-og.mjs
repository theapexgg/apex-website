/**
 * Renders public/og.jpg (1200x630) from the brand mark + minimal type.
 * Run: npm run generate:og
 */
import { Resvg } from '@resvg/resvg-js'
import sharp from 'sharp'
import { statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const brand = await sharp(join(root, 'scripts/logo-brand.jpeg'))
  .resize(1200, 630, { fit: 'cover', position: 'centre' })
  .png()
  .toBuffer()
const brandB64 = brand.toString('base64')

const svg = `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f4cf78"/>
      <stop offset="1" stop-color="#c99a3f"/>
    </linearGradient>
    <linearGradient id="veil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#020201" stop-opacity="0.15"/>
      <stop offset="0.55" stop-color="#020201" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#020201" stop-opacity="0.82"/>
    </linearGradient>
  </defs>

  <image href="data:image/png;base64,${brandB64}" width="1200" height="630" preserveAspectRatio="xMidYMid slice"/>
  <rect width="1200" height="630" fill="url(#veil)"/>

  <rect x="0" y="0" width="1200" height="3" fill="url(#gold)"/>
  <rect x="0" y="627" width="1200" height="3" fill="url(#gold)"/>

  <text x="600" y="520" text-anchor="middle" font-family="Bebas Neue"
        font-size="92" letter-spacing="10" fill="url(#gold)">THE APEX</text>
  <text x="600" y="580" text-anchor="middle" font-family="Oswald" font-weight="600"
        font-size="26" letter-spacing="8" fill="#eae4d6">PLAY.THEAPEX.GG</text>
</svg>
`

const resvg = new Resvg(svg, {
  fitTo: { mode: 'width', value: 1200 },
  font: {
    fontFiles: [
      join(root, 'scripts/fonts/BebasNeue.ttf'),
      join(root, 'scripts/fonts/Oswald-600.ttf'),
    ],
    loadSystemFonts: false,
  },
})

const out = join(root, 'public/og.jpg')
await sharp(resvg.render().asPng()).jpeg({ quality: 82, mozjpeg: true }).toFile(out)
console.log(`Wrote ${out} (${Math.round(statSync(out).size / 1024)}KB)`)
