// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { RpcResult, TicketWorktreeResult } from '../protocol/tracker.ts'
import { button, click, render, settle, setupDom, teardownDom } from './dom-test-support.ts'
import { clearDetailCache } from './detail-cache.ts'
import { TicketDetailView } from './ticket-detail-view.tsx'
import { makeDetail, makeSnapshot, makeTicket, ok } from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'

beforeEach(() => {
  clearDetailCache()
  setupDom()
})

afterEach(async () => {
  await teardownDom()
})

function worktree(created: boolean): TicketWorktreeResult {
  return {
    id: 'repo::/wt',
    path: '/wt',
    branch: 'feat/18-ticket-18',
    name: 'feat/18-ticket-18',
    created,
  } as TicketWorktreeResult
}

const FAILURE: RpcResult<TicketWorktreeResult> = {
  ok: false,
  error: { code: 'fetch-failed', message: 'git failed' },
}

function clientFor(createWorktree: PanelClient['createWorktree']): PanelClient {
  return {
    createWorktree,
    getDetail: async () => ok(makeDetail({ backend: 'github' })),
    refresh: async () => ok({ kind: 'snapshot', snapshot: makeSnapshot() }),
    getOptions: async () => ok({ labels: [], assignees: [] }),
    skillCommand: async () => ok({ style: 'claude' as const, source: 'default' as const }),
  } as unknown as PanelClient
}

async function mountDetail(client: PanelClient, onWorktreeCreated: () => void): Promise<void> {
  const ticket = makeTicket()
  await render(
    <TicketDetailView
      client={client}
      workspaceRoot="/ws"
      target={{ ref: ticket.ref, number: ticket.number, ticket }}
      snapshotTickets={[ticket]}
      copy={{ canCopy: true, copy: async () => ({ outcome: 'copied', reason: null }) }}
      backRef={null}
      onBack={() => undefined}
      onOpenBlocker={() => undefined}
      onSnapshot={() => undefined}
      baseline={null}
      onOpenEnvCheck={() => undefined}
      onWorktreeCreated={onWorktreeCreated}
    />,
  )
  await settle()
}

describe('asking for a refresh after "Create worktree" from the detail view', () => {
  it('asks exactly once after a worktree was created', async () => {
    const onCreated = vi.fn()
    await mountDetail(clientFor(async () => ok(worktree(true))), onCreated)

    await click(button('worktree-create'))
    await settle()

    expect(onCreated).toHaveBeenCalledTimes(1)
  })

  it('does not ask after a failure', async () => {
    const onCreated = vi.fn()
    await mountDetail(clientFor(async () => FAILURE), onCreated)

    await click(button('worktree-create'))
    await settle()

    expect(onCreated).not.toHaveBeenCalled()
  })

  it('does not ask when the worktree already exists', async () => {
    const onCreated = vi.fn()
    await mountDetail(clientFor(async () => ok(worktree(false))), onCreated)

    await click(button('worktree-create'))
    await settle()

    expect(onCreated).not.toHaveBeenCalled()
  })
})
