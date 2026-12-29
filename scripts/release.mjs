/**
 * node scripts/release.mjs bump X.Y.Z      write the version into every file that names it
 * node scripts/release.mjs publish X.Y.Z   tag origin/main, run release:check, push the tag
 */
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

import { publishRelease, writeBump } from './lib/release.mjs'

const cwd = resolve(import.meta.dirname, '..')
const [command, version = ''] = process.argv.slice(2)

const releaseCheck = () =>
  spawnSync(process.execPath, ['scripts/release-check.mjs'], { cwd, stdio: 'inherit' }).status === 0

try {
  if (command === 'bump') {
    writeBump(cwd, version)
    console.log(`Version is now ${version}.`)
  } else if (command === 'publish') {
    publishRelease({ cwd, version, check: releaseCheck })
    console.log(`Released v${version}.`)
  } else {
    throw new Error('Usage: node scripts/release.mjs <bump|publish> X.Y.Z')
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
