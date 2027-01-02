#!/usr/bin/env node
// PROTOTYPE. Runs the real factory tasks on cases from this repository's past and grades them without an LLM.
// Nothing here reads or writes GitHub issues. Each case gets its own small git repository without history.
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openRunner } from '../runner.mjs'
import { sh } from '../sh.mjs'
import { FAIL_MARK, tasks } from '../tasks.mjs'
import { CASES, PULL_REQUESTS } from './cases.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..', '..')
const args = process.argv.slice(2)
const option = (name, fallback) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback)
const check = args.includes('--check')
const jobs = option('--jobs', 4)
const repeat = check ? 1 : option('--repeat', 1)
const filter = args.find((a, i) => !a.startsWith('--') && !['--jobs', '--repeat'].includes(args[i - 1])) ?? ''

// Builds `main` at the base commit and, for review and rework, one pull request commit on top of it.
async function buildRepo(c, headSha = c.head, edits = c.edits ?? []) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'factory-eval-')))
  const close = () => rmSync(dir, { recursive: true, force: true })
  try {
    await fillRepo(dir, c, headSha, edits)
  } catch (error) {
    close()
    throw error
  }
  return { dir, close }
}

async function fillRepo(dir, c, headSha, edits) {
  const git = (...a) => sh('git', ['-C', dir, '-c', 'core.hooksPath=/dev/null', ...a])
  const commit = async (message) => {
    // The review standard is younger than some cases, and the factory always runs with the current one.
    copyFileSync(join(root, 'CODING_STANDARDS.md'), join(dir, 'CODING_STANDARDS.md'))
    await git('add', '-A')
    await git('commit', '-q', '--allow-empty', '-m', message)
  }
  // A fetch needs the full id.
  const full = async (sha) => (await sh('git', ['-C', root, 'rev-parse', `${sha}^{commit}`])).trim()
  await git('init', '-q')
  await git('fetch', '-q', '--depth', '1', root, await full(c.base))
  await git('checkout', '-q', '--orphan', 'main', 'FETCH_HEAD')
  await commit('base')
  if (headSha) {
    await git('fetch', '-q', '--depth', '1', root, await full(headSha))
    await git('checkout', '-q', '-b', c.branch)
    await git('rm', '-rq', '.')
    await git('checkout', 'FETCH_HEAD', '--', '.')
    for (const edit of edits) {
      if (edit.restore) {
        await git('checkout', 'main', '--', edit.restore)
        continue
      }
      const file = join(dir, edit.file)
      const before = readFileSync(file, 'utf8')
      if (before.split(edit.find).length !== 2) throw new Error(`The edit must match once in ${edit.file}`)
      writeFileSync(file, before.replace(edit.find, () => edit.replace))
    }
    await commit('change')
  }
  await git('checkout', '-q', '--detach')
}

// Puts the hidden test in a fresh clone of the branch and runs only that test.
async function hiddenTest(c, url, branch) {
  const runner = await openRunner(url, branch)
  try {
    copyFileSync(join(here, 'hidden', c.hidden.from), join(runner.dir, c.hidden.to))
    await runner.fenced('pnpm', ['exec', 'vitest', 'run', c.hidden.to])
    return null
  } catch (error) {
    return error.message
  } finally {
    runner.close()
  }
}

function readTicket(n) {
  const [first, ...rest] = readFileSync(join(here, 'tickets', `${n}.md`), 'utf8').split('\n')
  return { n, title: first.replace(/^# /, ''), body: rest.join('\n').trim(), open: true, trusted: true, assigned: false, comments: [] }
}

async function runCase(c) {
  const repo = await buildRepo(c)
  const agents = []
  let opened
  const hub = {
    url: repo.dir,
    ticket: async () => readTicket(c.ticket),
    claimTicket: async () => {},
    comment: async () => {},
    relabel: async () => {},
    openPr: async (pr) => ((opened = pr), 1),
  }
  const log = async (call) => {
    const reply = await call
    agents.push(reply)
    return reply
  }
  let runner
  try {
    runner = await openRunner(repo.dir, c.branch)
    const pr = c.branch ? { n: 1, branch: c.branch, comments: c.review ? [`${FAIL_MARK}\n${c.review}`] : [] } : null
    const outcome = await tasks[c.task]({ hub, n: c.ticket, pr, runner, log })
    const answer = agents.at(-1)?.answer
    return { ...(await grade(c, { answer, outcome, url: repo.dir, branch: opened?.branch ?? c.branch })), answer, usd: cost(agents) }
  } catch (error) {
    // A run that stops by itself is a result for implement and rework. For the others it is a broken eval.
    const kind = c.task === 'implement' || c.task === 'rework' ? 'fail' : 'error'
    return { result: kind, why: error.message.slice(0, 1500), answer: agents.at(-1)?.answer, usd: cost(agents) }
  } finally {
    runner?.close()
    repo.close()
  }
}
const cost = (agents) => agents.reduce((sum, a) => sum + a.usd, 0)

async function grade(c, { answer, outcome, url, branch }) {
  if (c.task === 'explore') {
    return { result: answer.category === c.expect ? 'pass' : 'fail', why: `said ${answer.category}, expected ${c.expect}` }
  }
  if (c.task === 'review') {
    const failed = answer.verdict === 'fail' || answer.problems.length > 0
    if (!c.bug) return { result: failed ? 'fail' : 'pass', why: failed ? 'false alarm on a good diff' : 'let a good diff through' }
    if (!failed) return { result: 'fail', why: 'let the bug through' }
    const found = c.bug.test(answer.problems.join('\n'))
    return { result: found ? 'pass' : 'fail', why: found ? 'found the bug' : 'failed the diff but did not name the known bug' }
  }
  if (outcome.next === 'human') return { result: 'fail', why: 'stopped for a person' }
  const failure = await hiddenTest(c, url, branch)
  return { result: failure ? 'fail' : 'pass', why: failure ? `hidden test failed: ${failure.slice(-1200)}` : 'hidden test passed' }
}

// Proves the cases themselves, without an agent: wrong diffs look green, and hidden tests tell wrong from right.
async function checkCase(c) {
  const repo = await buildRepo(c)
  let reference
  try {
    const problems = []
    if (c.task === 'review' || c.task === 'rework') {
      const runner = await openRunner(repo.dir, c.branch)
      try {
        const failure = await runner.checks()
        if (failure) problems.push(`the diff does not pass the normal checks: ${failure.slice(-1200)}`)
      } finally {
        runner.close()
      }
    }
    if (c.hidden) {
      reference = await buildRepo({ ...c, branch: 'reference' }, c.reference, [])
      const [before, after] = await Promise.all([
        hiddenTest(c, repo.dir, c.branch ?? 'main'),
        hiddenTest(c, reference.dir, 'reference'),
      ])
      if (!before) problems.push('the hidden test passes before any work')
      else if (!/AssertionError|expected/.test(before)) problems.push(`the hidden test breaks for another reason: ${before.slice(-800)}`)
      if (after) problems.push(`the hidden test fails on the known good answer: ${after.slice(-1200)}`)
    }
    return { result: problems.length ? 'fail' : 'pass', why: problems.join('\n') || 'valid case', usd: 0 }
  } catch (error) {
    return { result: 'error', why: error.message.slice(-1500), usd: 0 }
  } finally {
    repo.close()
    reference?.close()
  }
}

const passed = (r) => r.result === 'pass'
const rate = (rows, good = passed) => `${rows.filter(good).length}/${rows.length}`
function summary(rows) {
  const of = (task, test = () => true) => rows.filter((r) => r.task === task && test(r))
  const lines = [
    // `human` instead of `invalid` still stops the chain. Only `easy` on a bad ticket does harm.
    ['explore: stops a bad ticket', of('explore', (r) => r.expect !== 'easy'), (r) => r.answer && r.answer.category !== 'easy'],
    ['explore: starts a good ticket', of('explore', (r) => r.expect === 'easy')],
    ['explore: names the right category', of('explore')],
    ['review: finds the known bug', of('review', (r) => r.hasBug)],
    ['review: passes a good diff', of('review', (r) => !r.hasBug)],
    ['implement: hidden test passes', of('implement')],
    ['rework: hidden test passes', of('rework')],
  ]
  return lines.filter(([, r]) => r.length).map(([name, r, good]) => `${name.padEnd(34)} ${rate(r, good)}`).join('\n')
}

// Pull request heads may not be on a local branch. This only reads git objects.
await sh('git', ['-C', root, 'fetch', '-q', 'origin', ...PULL_REQUESTS.map((n) => `refs/pull/${n}/head`)])
const todo = CASES.filter((c) => c.id.includes(filter)).flatMap((c) => Array.from({ length: repeat }, () => c))
if (!todo.length) throw new Error(`No case matches "${filter}"`)
console.log(`${check ? 'Checking' : 'Running'} ${todo.length} case(s), ${jobs} at a time`)
const started = Date.now()
const rows = []
await Promise.all(
  Array.from({ length: jobs }, async () => {
    for (let c; (c = todo.shift()); ) {
      const begin = Date.now()
      const graded = await (check ? checkCase(c) : runCase(c)).catch((e) => ({ result: 'error', why: e.message, usd: 0 }))
      const row = { id: c.id, task: c.task, expect: c.expect, hasBug: Boolean(c.bug), seconds: Math.round((Date.now() - begin) / 1000), ...graded }
      rows.push(row)
      console.log(`${row.result.toUpperCase().padEnd(5)} ${c.id.padEnd(32)} ${String(row.seconds).padStart(4)}s $${row.usd.toFixed(2)}  ${row.why.split('\n')[0].slice(0, 110)}`)
    }
  }),
)
const usd = rows.reduce((sum, r) => sum + r.usd, 0)
if (!check) console.log(`\n${summary(rows)}`)
const out = join(here, '..', '.state', 'eval', `${started}${check ? '-check' : ''}.json`)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify({ started: new Date(started).toISOString(), model: process.env.FACTORY_MODEL ?? 'default', usd, rows }, null, 2))
console.log(`\n${rate(rows)} passed, $${usd.toFixed(2)}, ${Math.round((Date.now() - started) / 1000)}s. Details: ${out}`)
process.exitCode = rows.some((r) => r.result === 'error' || (check && r.result !== 'pass')) ? 1 : 0
