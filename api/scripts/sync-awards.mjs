/**
 * Thin wrapper so ops can run:
 *   node --env-file=.env scripts/sync-awards.mjs
 *
 * Delegates to the TypeScript entry via tsx.
 */
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = dirname(fileURLToPath(import.meta.url))
const apiRoot = join(dir, '..')
const script = join(dir, 'sync-awards.ts')

const result = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['tsx', '--env-file=.env', script],
  { cwd: apiRoot, stdio: 'inherit', shell: process.platform === 'win32' },
)

process.exit(result.status ?? 1)
