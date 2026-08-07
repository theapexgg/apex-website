/**
 * Generates sized logo assets from scripts/logo-master.png:
 *   public/logo.png             256px transparent (topbar/footer, retina-safe)
 *   public/favicon.png          64px transparent
 *   public/apple-touch-icon.png 180px on brand-dark background
 * Run: node scripts/prepare-logo.mjs
 */
import sharp from 'sharp'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const master = join(root, 'scripts/logo-master.png')

const trimmed = await sharp(master).trim().toBuffer()

await sharp(trimmed).resize(256, 256, { fit: 'inside' }).png().toFile(join(root, 'public/logo.png'))
await sharp(trimmed).resize(64, 64, { fit: 'inside' }).png().toFile(join(root, 'public/favicon.png'))

// Apple touch icons get no transparency — flatten onto the brand near-black with padding.
const emblem = await sharp(trimmed).resize(140, 140, { fit: 'inside' }).png().toBuffer()
await sharp({
  create: { width: 180, height: 180, channels: 4, background: '#020201' },
})
  .composite([{ input: emblem, gravity: 'center' }])
  .png()
  .toFile(join(root, 'public/apple-touch-icon.png'))

console.log('Logo assets written to public/')
