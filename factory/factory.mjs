#!/usr/bin/env node
// PROTOTYPE. Software factory after Matt Pocock: explore -> implement -> review <-> rework -> human.
// The orchestrator is this script, not an agent. Labels hold the state; a run never waits for a person.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dryHub, LABELS, liveHub } from './hub.mjs'
import { openRunner } from './runner.mjs'
import { tasks, ticketOf } from './tasks.mjs'

const REPO = 'pnm1133/orca-mattpocock-workflow'
const stateDir = join(dirname(fileURLToPath(import.meta.url)), '.state')

async function runOne(hub, { task, n }) {
  const started = Date.now()
  const agents = []
  const log = async (call) => {
    const reply = await call
    agents.push({ usd: reply.usd, session: reply.session, answer: reply.answer })
    return reply
  }
  console.log(`▶ ${task} #${n}`)
  await hub.relabel(n, task, 'running')
  let runner
  let outcome
  try {
    const pr = task === 'review' || task === 'rework' ? await hub.pr(n) : null
    const ticket = await hub.ticket(pr ? ticketOf(pr) : n)
    if (!ticket.open) throw new Error(`Ticket #${ticket.n} is closed`)
    if (!ticket.trusted) throw new Error(`Ticket #${ticket.n} comes from outside the project, so a person reads it first`)
    runner = await openRunner(hub.url, pr?.branch)
    outcome = await tasks[task]({ hub, n, pr, runner, log })
  } catch (error) {
    outcome = { next: 'human', note: `error: ${error.message.split('\n')[0]}`, error: error.message }
    await hub.comment(n, `**Factory ${task}: run failed.**\n\n\`\`\`\n${error.message.slice(0, 3000)}\n\`\`\``)
  } finally {
    runner?.close()
  }
  await hub.relabel(n, 'running', outcome.next)
  const seconds = Math.round((Date.now() - started) / 1000)
  const usd = agents.reduce((sum, a) => sum + a.usd, 0)
  mkdirSync(join(stateDir, 'runs'), { recursive: true })
  writeFileSync(join(stateDir, 'runs', `${started}-${task}-${n}.json`), JSON.stringify({ task, n, seconds, usd, ...outcome, agents }, null, 2))
  console.log(`  → ${outcome.next ? LABELS[outcome.next] : 'finished'} (${seconds}s, $${usd.toFixed(2)})${outcome.note ? ` ${outcome.note}` : ''}`)
  if (outcome.follow) return outcome.follow
  return outcome.next && outcome.next !== 'human' ? { task: outcome.next, n } : null
}

let stopping = false
// GitHub's label lists lag behind writes. So a chain follows its own next step without asking the list,
// and an item from the list runs only if the label is still on it.
async function follow(hub, step) {
  while (step && !stopping) step = await runOne(hub, step)
}
async function drain(hub) {
  for (const step of await hub.queued()) {
    if (!stopping && (await hub.hasLabel(step.n, step.task))) await follow(hub, step)
  }
}

// One factory process at a time. Inside it, runs go one after another.
function lock() {
  const file = join(stateDir, 'lock')
  mkdirSync(stateDir, { recursive: true })
  if (existsSync(file)) {
    const pid = Number(readFileSync(file, 'utf8'))
    try {
      process.kill(pid, 0)
    } catch {
      rmSync(file)
    }
  }
  writeFileSync(file, String(process.pid), { flag: 'wx' })
  process.on('exit', () => rmSync(file, { force: true }))
}

const live = process.argv.includes('--live')
const [command, arg] = process.argv.slice(2).filter((a) => a !== '--live')
const usage = 'Usage: node factory/factory.mjs start <ticket> | work | watch | setup [--live]'
if (!['start', 'work', 'watch', 'setup'].includes(command) || (command === 'start' && !/^\d+$/.test(arg ?? ''))) {
  console.error(usage)
  process.exit(1)
}
if (process.platform !== 'darwin') {
  console.error('This prototype fences its runs with the macOS sandbox, so it only runs on macOS.')
  process.exit(1)
}
lock()
process.on('SIGINT', () => (stopping = true))
console.log(live ? 'LIVE: this writes to GitHub' : 'DRY RUN: every write stays in factory/.state/')
const hub = live ? await liveHub(REPO) : await dryHub(REPO, stateDir)
if (command === 'setup') await hub.setup()
if (command === 'start') {
  await hub.relabel(Number(arg), null, 'explore')
  await follow(hub, { task: 'explore', n: Number(arg) })
}
if (command === 'work') await drain(hub)
while (command === 'watch' && !stopping) {
  await drain(hub)
  for (let s = 0; s < 60 && !stopping; s++) await new Promise((r) => setTimeout(r, 1000))
}
