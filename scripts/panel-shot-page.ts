/**
 * The page that `scripts/panel-shot.mjs` takes a picture of: the real panel, with sample tickets in
 * place of the worker. It clicks the requested elements, then reports `panel-shot:ready` or
 * `panel-shot:failed` on the console.
 */
import type { OrcaFrame } from '../src/panel/host.ts'
import { full, makeDetail, makeSnapshot, makeTicket, ok } from '../src/panel/ticket-detail-test-support.ts'
import { WORKSPACE_CURRENT_METHOD } from '../src/panel/transport.ts'
import { SKILL_COMMAND_METHOD } from '../src/protocol/skill-command.ts'
import { RPC_METHODS, type TicketSnapshot } from '../src/protocol/tracker.ts'

/** How long one element may take to appear. */
const CLICK_TIMEOUT_MS = 5_000
const POLL_MS = 50

const query = new URLSearchParams(location.search)
const locale = query.get('locale') ?? 'en'
const clicks = (query.get('click') ?? '').split(',').filter((id) => id !== '')

/** One ticket per action group, plus all three agent states on In progress rows. */
const NOW = Date.now()
const TICKETS: readonly TicketSnapshot[] = [
  makeTicket({
    ref: '#21', number: 21, title: 'Sort the ticket list by the last update', labels: ['needs-triage'],
    status: 'open', skillAction: 'triage', skillActionReason: 'needs-triage',
  }),
  makeTicket({
    ref: '#20', number: 20, title: 'Search box loses its focus after a refresh', labels: ['ready-for-agent'],
    linkedPullRequests: [{ number: 30, url: 'https://github.com/acme/repo/pull/30', state: 'open', draft: true }],
  }),
  makeTicket({
    ref: '#22', number: 22, title: 'Show agent progress on each in-progress row', labels: ['enhancement', 'ready-for-agent'],
    category: 'enhancement',
  }),
  makeTicket({
    ref: '#23', number: 23, title: 'Keep narrow sidebar rows readable when text wraps', labels: ['ready-for-agent'],
  }),
  makeTicket({
    ref: '#19', number: 19, title: 'Export the overview as a table', labels: ['enhancement', 'ready-for-agent'],
    category: 'enhancement',
  }),
  makeTicket({
    ref: '#18', number: 18, title: 'Show the export date in the table', labels: ['ready-for-agent'],
    status: 'blocked', openBlockers: 1, blockedBy: ['#19'], skillAction: 'none', skillActionReason: 'blocked',
  }),
  makeTicket({
    ref: '#17', number: 17, title: 'Wrong count after a ticket is closed', labels: ['bug'], category: 'bug',
    state: 'closed', status: 'closed', skillAction: 'none', skillActionReason: 'closed',
  }),
]

const snapshot = makeSnapshot({
  tickets: TICKETS,
  fetchedAt: NOW,
  hierarchy: 'native',
  workProgress: { '#20': 'in-progress', '#22': 'in-progress', '#23': 'in-progress' },
  agentState: {
    '#20': { state: 'waiting', lastActivityAt: NOW - 2 * 60 * 60 * 1000 },
    '#22': { state: 'working', lastActivityAt: NOW - 5 * 60 * 1000 },
    '#23': { state: 'stopped', lastActivityAt: NOW - 26 * 60 * 60 * 1000 },
  },
})

/** Answers one panel request. A request without sample data is refused, and the panel shows its error. */
function answer(name: string, input: unknown): unknown {
  switch (name) {
    case WORKSPACE_CURRENT_METHOD:
      return ok({ root: '/sample', contextKey: 'sample', candidates: [] })
    case SKILL_COMMAND_METHOD:
      return ok({ style: 'claude', source: 'default' })
    case RPC_METHODS.snapshotGet:
    case RPC_METHODS.snapshotLoadMore:
    case RPC_METHODS.snapshotResolveBlockers:
      return ok(snapshot)
    case RPC_METHODS.snapshotRefresh:
      return ok(full(snapshot))
    case RPC_METHODS.ticketOptions:
      return ok({ labels: [], assignees: [] })
    case RPC_METHODS.ticketGet: {
      const ref = typeof input === 'object' && input !== null && 'ref' in input ? input.ref : undefined
      const ticket = TICKETS.find((row) => row.ref === ref)
      if (ticket === undefined) break
      const { number, title, state, labels } = ticket
      return ok(
        makeDetail({
          ref: ticket.ref, number, title, state, labels, backend: 'github',
          capabilities: { labels: true, assignees: true, state: true, link: true, delete: false },
          body: '## Steps\n\n1. Open the panel.\n2. Look at the list.\n\nThe result is **not** what the user expects.',
        }),
      )
    }
  }
  throw new Error(`no sample data for ${name}`)
}

const subscription = { dispose: () => undefined }
const stored = new Map<string, unknown>()
const frame: OrcaFrame = {
  plugin: {
    request: async (name, input) => answer(name, input),
    on: () => subscription,
  },
  storage: {
    get: async (key) => stored.get(key),
    set: async (key, value) => void stored.set(key, value),
    delete: async (key) => void stored.delete(key),
    keys: async () => [...stored.keys()],
  },
  locale,
  on: () => subscription,
}
window.orca = frame

/** Clicks the element with this `data-testid`, as soon as it exists. */
async function clickWhenShown(testId: string): Promise<void> {
  const selector = `[data-testid="${CSS.escape(testId)}"]`
  for (let waited = 0; waited <= CLICK_TIMEOUT_MS; waited += POLL_MS) {
    const element = document.querySelector(selector)
    if (element !== null) {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
      return
    }
    await new Promise((done) => setTimeout(done, POLL_MS))
  }
  const shown = [...document.querySelectorAll('[data-testid]')].map((node) => node.getAttribute('data-testid'))
  throw new Error(`no element "${testId}" to click. On this screen: ${[...new Set(shown)].join(', ')}`)
}

// The panel reads `window.orca` while its module loads, so it must load after the lines above.
void import('../src/panel/main.tsx')
  .then(async () => {
    await clickWhenShown('task-panel')
    for (const testId of clicks) await clickWhenShown(testId)
    console.log('panel-shot:ready')
  })
  .catch((error: unknown) => {
    console.log(`panel-shot:failed ${error instanceof Error ? error.message : String(error)}`)
  })
