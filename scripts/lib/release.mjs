/**
 * Release gates shared by scripts/release.mjs and its tests.
 *
 * `release-check.mjs` judges the publish tree of a tagged commit. This module covers what happens
 * around it: every file that names the version agrees, and a tag is created and pushed only for a
 * version that is already on origin/main.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const VERSION_FILES = ['package.json', 'orca-plugin.json', 'README.md', 'README.zh-CN.md']

const SEMVER = /^\d+\.\d+\.\d+$/

/** The version sits in the `version` field of a JSON file and in the pinned install of a README. */
function versionPattern(path) {
  return path.endsWith('.json')
    ? /("version":\s*")(\d+\.\d+\.\d+)(?=")/g
    : /(orca-mattpocock-workflow@v)(\d+\.\d+\.\d+)/g
}

export function readFiles(cwd) {
  return Object.fromEntries(VERSION_FILES.map((p) => [p, readFileSync(join(cwd, p), 'utf8')]))
}

export function versionProblems(files, expected) {
  return Object.entries(files).flatMap(([path, text]) => {
    const found = [...text.matchAll(versionPattern(path))].map((m) => m[2])
    if (found.length === 0) return [`${path}: no version found`]
    return found.filter((v) => v !== expected).map((v) => `${path}: ${v}, expected ${expected}`)
  })
}

function isNewer(next, current) {
  const [a, b] = [next, current].map((v) => v.split('.').map(Number))
  const i = a.findIndex((part, k) => part !== b[k])
  return i >= 0 && a[i] > b[i]
}

export function bumpFiles(files, next) {
  if (!SEMVER.test(next)) throw new Error(`"${next}" is not an X.Y.Z version`)
  const current = JSON.parse(files['orca-plugin.json']).version
  if (!isNewer(next, current)) throw new Error(`${next} is not newer than ${current}`)
  const bumped = Object.fromEntries(
    Object.entries(files).map(([path, text]) => [
      path,
      text.replace(versionPattern(path), `$1${next}`),
    ]),
  )
  const problems = versionProblems(bumped, next)
  if (problems.length > 0) throw new Error(problems.join('\n'))
  return bumped
}

export function writeBump(cwd, next) {
  for (const [path, text] of Object.entries(bumpFiles(readFiles(cwd), next)))
    writeFileSync(join(cwd, path), text)
}

function git(cwd, ...args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr.trim()}`)
  return result.stdout.trim()
}

/**
 * Tags `version` on origin/main, runs `check`, and pushes only the tag. Every refusal and every
 * failure leaves no new tag behind, so the same command can run again.
 */
export function publishRelease({ cwd, version, check }) {
  if (!SEMVER.test(version)) throw new Error(`"${version}" is not an X.Y.Z version`)
  const tag = `v${version}`
  if (git(cwd, 'status', '--porcelain') !== '') throw new Error('The worktree is not clean')
  git(cwd, 'fetch', '-q', 'origin', 'main')
  if (git(cwd, 'rev-parse', 'HEAD') !== git(cwd, 'rev-parse', 'origin/main'))
    throw new Error('HEAD is not origin/main. Run: git switch --detach origin/main')
  const problems = versionProblems(readFiles(cwd), version)
  if (problems.length > 0)
    throw new Error(`Is the version bump merged?\n${problems.join('\n')}`)
  if (git(cwd, 'tag', '-l', tag) !== '' || git(cwd, 'ls-remote', '--tags', 'origin', tag) !== '')
    throw new Error(`${tag} already exists`)
  git(cwd, 'tag', '-a', tag, '-m', tag)
  try {
    if (!check()) throw new Error('The release check failed')
    git(cwd, 'push', '-q', 'origin', tag)
  } catch (error) {
    git(cwd, 'tag', '-d', tag)
    throw error
  }
}
