import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { VERSION_FILES, bumpFiles, publishRelease, readFiles, versionProblems } from './release.mjs'

const repoRoot = resolve(import.meta.dirname, '../..')

function files(version) {
  return {
    'package.json': `{\n  "name": "x",\n  "version": "${version}"\n}\n`,
    'orca-plugin.json': `{\n  "manifestVersion": 2,\n  "version": "${version}"\n}\n`,
    'README.md': `orca plugin install pnm1133/orca-mattpocock-workflow@v${version}\n`,
    'README.zh-CN.md': `orca plugin install pnm1133/orca-mattpocock-workflow@v${version}\n`,
  }
}

describe('version files', () => {
  it('agree with the manifest in this repository', () => {
    const real = readFiles(repoRoot)
    const { version } = JSON.parse(real['orca-plugin.json'])
    expect(versionProblems(real, version)).toEqual([])
  })

  it('names every file that is stale or lost its version', () => {
    const broken = { ...files('1.3.0'), 'README.md': files('1.2.0')['README.md'] }
    broken['README.zh-CN.md'] = 'no version here\n'
    expect(versionProblems(broken, '1.3.0')).toEqual([
      'README.md: 1.2.0, expected 1.3.0',
      'README.zh-CN.md: no version found',
    ])
  })

  it('bumps all four files', () => {
    expect(bumpFiles(files('1.2.9'), '1.10.0')).toEqual(files('1.10.0'))
  })

  it.each(['1.2.9', '1.2.0', 'v1.3.0', '1.3'])('refuses to bump from 1.2.9 to %s', (next) => {
    expect(() => bumpFiles(files('1.2.9'), next)).toThrow()
  })
})

describe('publishRelease', () => {
  const dirs = []
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

  function commit(cwd, version) {
    for (const [path, text] of Object.entries(files(version))) writeFileSync(join(cwd, path), text)
    git(cwd, 'add', ...VERSION_FILES)
    git(cwd, 'commit', '-q', '--allow-empty', '-m', version)
  }

  /** A clone whose origin/main carries `version`. */
  function setup(version = '1.3.0') {
    const root = mkdtempSync(join(tmpdir(), 'release-'))
    dirs.push(root)
    const origin = join(root, 'origin.git')
    const clone = join(root, 'clone')
    git(root, 'init', '-q', '--bare', '-b', 'main', origin)
    git(root, 'clone', '-q', origin, clone)
    for (const [key, value] of [
      ['user.name', 'test'],
      ['user.email', 'test@example.com'],
      ['commit.gpgsign', 'false'],
      ['tag.gpgsign', 'false'],
    ])
      git(clone, 'config', key, value)
    git(clone, 'switch', '-q', '-c', 'main')
    commit(clone, version)
    git(clone, 'push', '-q', 'origin', 'main')
    const tags = () => [git(clone, 'tag', '-l'), git(origin, 'tag', '-l')]
    return { clone, origin, tags }
  }

  const pass = () => true

  it('pushes an annotated tag once the check passes', () => {
    const { clone, origin, tags } = setup()
    publishRelease({ cwd: clone, version: '1.3.0', check: pass })
    expect(tags()).toEqual(['v1.3.0', 'v1.3.0'])
    expect(git(origin, 'cat-file', '-t', 'v1.3.0')).toBe('tag')
  })

  it('refuses while the version bump is not merged into main', () => {
    const { clone, tags } = setup('1.2.0')
    git(clone, 'switch', '-q', '-c', 'chore/release')
    commit(clone, '1.3.0')
    expect(() => publishRelease({ cwd: clone, version: '1.3.0', check: pass })).toThrow(
      /origin\/main/,
    )
    git(clone, 'switch', '-q', 'main')
    expect(() => publishRelease({ cwd: clone, version: '1.3.0', check: pass })).toThrow(
      /1\.2\.0, expected 1\.3\.0/,
    )
    expect(tags()).toEqual(['', ''])
  })

  it('refuses a dirty worktree', () => {
    const { clone, tags } = setup()
    writeFileSync(join(clone, 'stray.txt'), 'x')
    expect(() => publishRelease({ cwd: clone, version: '1.3.0', check: pass })).toThrow(/clean/)
    expect(tags()).toEqual(['', ''])
  })

  it('leaves no tag behind when the check fails', () => {
    const { clone, tags } = setup()
    expect(() => publishRelease({ cwd: clone, version: '1.3.0', check: () => false })).toThrow(
      /check failed/,
    )
    expect(tags()).toEqual(['', ''])
  })

  it('refuses a version that origin already tagged', () => {
    const { clone, tags } = setup()
    publishRelease({ cwd: clone, version: '1.3.0', check: pass })
    git(clone, 'tag', '-d', 'v1.3.0')
    expect(() => publishRelease({ cwd: clone, version: '1.3.0', check: pass })).toThrow(/already/)
    expect(tags()).toEqual(['', 'v1.3.0'])
  })

  it('reads the real files by the same list it bumps', () => {
    const real = readFiles(repoRoot)
    expect(Object.keys(real)).toEqual(VERSION_FILES)
    expect(real['package.json']).toBe(readFileSync(join(repoRoot, 'package.json'), 'utf8'))
  })
})
