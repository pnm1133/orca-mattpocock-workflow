// PROTOTYPE. The ticket tracker and the git host, behind one interface.
// liveHub writes to GitHub. dryHub reads real tickets and keeps every write in factory/.state/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { sh } from './sh.mjs'

export const LABELS = {
  explore: 'factory:explore',
  implement: 'factory:implement',
  review: 'factory:review',
  rework: 'factory:rework',
  running: 'factory:running',
  human: 'factory:human',
}
const TICKET_TASKS = ['explore', 'implement']
const PR_TASKS = ['rework', 'review']
const TRUSTED = new Set(['OWNER', 'MEMBER', 'COLLABORATOR'])

const gh = async (...args) => (await sh('gh', args)).trim()
const ghJson = async (...args) => JSON.parse(await gh(...args))

async function readTicket(repo, n) {
  const [issue, pages] = await Promise.all([
    ghJson('api', `repos/${repo}/issues/${n}`),
    ghJson('api', '--paginate', '--slurp', `repos/${repo}/issues/${n}/comments`),
  ])
  if (issue.pull_request) throw new Error(`#${n} is a pull request, not a ticket`)
  return {
    n,
    title: issue.title,
    body: issue.body ?? '',
    open: issue.state === 'open',
    trusted: TRUSTED.has(issue.author_association),
    assigned: issue.assignees.length > 0,
    // The repository is public: text from strangers never reaches an agent.
    comments: pages.flat().filter((c) => TRUSTED.has(c.author_association)).map((c) => c.body),
  }
}

export async function liveHub(repo) {
  const url = `https://github.com/${repo}.git`
  const kindOf = (task) => (TICKET_TASKS.includes(task) ? 'issue' : 'pr')
  return {
    url,
    ticket: (n) => readTicket(repo, n),
    async claimTicket(n) {
      await gh('issue', 'edit', String(n), '-R', repo, '--add-assignee', '@me')
    },
    async pr(n) {
      const pr = await ghJson('pr', 'view', String(n), '-R', repo, '--json', 'headRefName,isCrossRepository,state')
      if (pr.isCrossRepository || pr.state !== 'OPEN') throw new Error(`PR #${n} is closed or comes from a fork`)
      const pages = await ghJson('api', '--paginate', '--slurp', `repos/${repo}/issues/${n}/comments`)
      const comments = pages.flat().filter((c) => TRUSTED.has(c.author_association)).map((c) => c.body)
      return { n, branch: pr.headRefName, comments }
    },
    async queued() {
      const found = []
      for (const task of [...PR_TASKS, ...TICKET_TASKS]) {
        const items = await ghJson(kindOf(task), 'list', '-R', repo, '--state', 'open', '--label', LABELS[task], '--json', 'number')
        found.push(...items.map((i) => ({ task, n: i.number })))
      }
      return found
    },
    async hasLabel(n, task) {
      const issue = await ghJson('api', `repos/${repo}/issues/${n}`)
      return issue.labels.some((l) => l.name === LABELS[task])
    },
    async relabel(n, from, to) {
      const args = ['issue', 'edit', String(n), '-R', repo]
      if (from) args.push('--remove-label', LABELS[from])
      if (to) args.push('--add-label', LABELS[to])
      await gh(...args)
    },
    comment: (n, body) => gh('issue', 'comment', String(n), '-R', repo, '--body', body),
    async openPr({ branch, title, body }) {
      const link = await gh('pr', 'create', '-R', repo, '--draft', '--base', 'main', '--head', branch, '--title', title, '--body', body)
      return Number(link.split('/').pop())
    },
    async setup() {
      for (const name of Object.values(LABELS)) {
        await gh('label', 'create', name, '-R', repo, '--color', 'C5DEF5', '--description', 'Software factory prototype', '--force')
      }
    },
  }
}

export async function dryHub(repo, stateDir) {
  const origin = join(stateDir, 'origin.git')
  const file = join(stateDir, 'state.json')
  mkdirSync(stateDir, { recursive: true })
  const github = `https://github.com/${repo}.git`
  if (!existsSync(origin)) await sh('git', ['clone', '-q', '--bare', '--single-branch', '--branch', 'main', github, origin])
  else await sh('git', ['-C', origin, 'fetch', '-q', github, '+main:main'])

  const load = () => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { items: {}, nextPr: 9001 })
  const change = (fn) => {
    const state = load()
    const result = fn(state)
    writeFileSync(file, JSON.stringify(state, null, 2))
    return result
  }
  const item = (state, n) => (state.items[n] ??= { labels: [], comments: [] })

  return {
    url: origin,
    async ticket(n) {
      const ticket = await readTicket(repo, n)
      return { ...ticket, comments: [...ticket.comments, ...(load().items[n]?.comments ?? [])] }
    },
    async claimTicket() {},
    async pr(n) {
      const pr = load().items[n]
      if (!pr?.branch) throw new Error(`No dry-run PR #${n}`)
      return { n, branch: pr.branch, comments: pr.comments }
    },
    async queued() {
      const items = Object.entries(load().items)
      return [...PR_TASKS, ...TICKET_TASKS].flatMap((task) =>
        items.filter(([, i]) => i.labels.includes(LABELS[task])).map(([n]) => ({ task, n: Number(n) })),
      )
    },
    async hasLabel(n, task) {
      return load().items[n]?.labels.includes(LABELS[task]) ?? false
    },
    async relabel(n, from, to) {
      change((s) => {
        const it = item(s, n)
        it.labels = it.labels.filter((l) => l !== LABELS[from])
        if (to) it.labels.push(LABELS[to])
      })
    },
    async comment(n, body) {
      change((s) => item(s, n).comments.push(body))
    },
    async openPr({ branch, title, body }) {
      return change((s) => {
        const n = s.nextPr++
        s.items[n] = { labels: [], comments: [], branch, title, body, draft: true }
        return n
      })
    },
    async setup() {},
  }
}
