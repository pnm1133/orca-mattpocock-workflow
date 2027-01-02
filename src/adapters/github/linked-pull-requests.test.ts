import { describe, expect, it } from 'vitest'

import type { CommandRunner } from '../../core/ticket.ts'
import { GIT_REMOTES_OUTPUT, ghDetailOutput, ghIssueDetailNode } from './fixtures.ts'
import { createGithubTracker } from './tracker.ts'

const NOW = 1_700_000_000_000
const SINCE = Date.parse('2026-11-13T00:00:00Z')
const PR_URL = 'https://github.com/cnzgray/dsh-mattpocock-workflow/pull/'

function pr(number: number, state: 'OPEN' | 'MERGED' | 'CLOSED', isDraft?: unknown) {
  return { number, state, url: `${PR_URL}${String(number)}`, ...(isDraft === undefined ? {} : { isDraft }) }
}

function linked(number: number, state: 'open' | 'merged', draft?: boolean) {
  return { number, state, url: `${PR_URL}${String(number)}`, ...(draft === undefined ? {} : { draft }) }
}

function issueNode(number: number, pullRequests: readonly unknown[]) {
  return {
    number,
    title: `ticket ${String(number)}`,
    state: 'OPEN',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-02T00:00:00Z',
    closedByPullRequestsReferences: { nodes: pullRequests },
  }
}

function connection(nodes: readonly unknown[], endCursor: string | null = null) {
  return { totalCount: nodes.length, pageInfo: { hasNextPage: endCursor !== null, endCursor }, nodes }
}

function response(fields: Record<string, unknown>): string {
  return JSON.stringify({
    data: {
      viewer: { login: 'cnzgray' },
      repository: { nameWithOwner: 'cnzgray/dsh-mattpocock-workflow', ...fields },
    },
  })
}

function fakeGh(reply: (args: readonly string[]) => string) {
  const calls: (readonly string[])[] = []
  const run: CommandRunner = async (command, args) => {
    if (command === 'git') return { stdout: GIT_REMOTES_OUTPUT, stderr: '' }
    calls.push(args)
    return { stdout: reply(args), stderr: '' }
  }
  return { calls, tracker: createGithubTracker({ run, now: () => NOW }) }
}

const queryOf = (args: readonly string[]) => args.find((arg) => arg.startsWith('query=')) ?? ''

describe('GitHub linked pull requests: list', () => {
  it('reads open and merged pull requests and leaves a ticket without one unchanged', async () => {
    const { tracker, calls } = fakeGh(() =>
      response({
        issues: connection([
          issueNode(9, [pr(11, 'MERGED'), pr(12, 'OPEN'), pr(13, 'CLOSED'), null]),
          issueNode(10, []),
          issueNode(14, [pr(15, 'CLOSED')]),
        ]),
      }),
    )

    const snapshot = await tracker.fetchSnapshot('/workspace')

    expect(snapshot.tickets[0]?.linkedPullRequests).toEqual([linked(11, 'merged'), linked(12, 'open')])
    expect(snapshot.tickets[1]).not.toHaveProperty('linkedPullRequests')
    expect(snapshot.tickets[2]).not.toHaveProperty('linkedPullRequests')
    // One request for the whole page, never one per ticket.
    expect(calls).toHaveLength(1)
    expect(queryOf(calls[0] ?? [])).toContain('closedByPullRequestsReferences(first: 10)')
  })
})

describe('GitHub linked pull requests: draft flag', () => {
  it('reads isDraft of draft, ready and merged pull requests into draft', async () => {
    const { tracker, calls } = fakeGh(() =>
      response({
        issues: connection([issueNode(9, [pr(11, 'OPEN', true), pr(12, 'OPEN', false), pr(13, 'MERGED', false)])]),
      }),
    )

    const snapshot = await tracker.fetchSnapshot('/workspace')

    expect(snapshot.tickets[0]?.linkedPullRequests).toEqual([
      linked(11, 'open', true),
      linked(12, 'open', false),
      linked(13, 'merged', false),
    ])
    expect(queryOf(calls[0] ?? [])).toContain('state isDraft')
  })

  it('omits draft when isDraft is missing or not a boolean', async () => {
    const { tracker } = fakeGh(() =>
      response({ issues: connection([issueNode(9, [pr(11, 'OPEN'), pr(12, 'OPEN', 'yes')])]) }),
    )

    const snapshot = await tracker.fetchSnapshot('/workspace')

    expect(snapshot.tickets[0]?.linkedPullRequests).toEqual([linked(11, 'open'), linked(12, 'open')])
    expect(snapshot.tickets[0]?.linkedPullRequests?.[0]).not.toHaveProperty('draft')
  })
})

describe('GitHub linked pull requests: detail', () => {
  it('reads the pull requests of one ticket', async () => {
    const { tracker, calls } = fakeGh(() =>
      ghDetailOutput({
        ...ghIssueDetailNode({ number: 9, title: 'ticket 9' }),
        closedByPullRequestsReferences: { nodes: [pr(11, 'MERGED')] },
      }),
    )

    const detail = await tracker.fetchDetail?.('/workspace', { ref: '#9', number: 9 })

    expect(detail?.linkedPullRequests).toEqual([linked(11, 'merged')])
    expect(queryOf(calls[0] ?? [])).toContain('closedByPullRequestsReferences(first: 10)')
  })
})

// Linking a pull request does not move the issue's `updatedAt`, so the changes window misses it.
describe('GitHub linked pull requests: incremental refresh', () => {
  it('reads the open blocker count of every loaded ticket with the links, on each page', async () => {
    const node = (number: number, blockedBy: number) => ({
      ...issueNode(number, []),
      issueDependenciesSummary: { blockedBy },
    })
    const { tracker, calls } = fakeGh((args) =>
      args.includes('after=page-2')
        ? response({ linked: connection([node(14, 2)]) })
        : response({
            issues: connection([]),
            linked: connection([node(9, 0), node(10, 1)], 'page-2'),
          }),
    )

    const changes = await tracker.fetchChanges?.('/workspace', SINCE, 3)

    expect([...(changes?.openBlockers ?? [])]).toEqual([['#9', 0], ['#10', 1], ['#14', 2]])
    expect(calls).toHaveLength(2)
    for (const call of calls) {
      expect(queryOf(call).split('linked:')[1]).toContain('issueDependenciesSummary { blockedBy }')
    }
  })

  it('re-reads the links of the loaded tickets in the same request', async () => {
    const { tracker, calls } = fakeGh(() =>
      response({
        issues: connection([]),
        linked: connection([issueNode(9, [pr(11, 'OPEN')]), issueNode(10, [])]),
      }),
    )

    const changes = await tracker.fetchChanges?.('/workspace', SINCE, 2)

    expect(changes?.tickets).toEqual([])
    expect([...(changes?.linkedPullRequests ?? [])]).toEqual([
      ['#9', [linked(11, 'open')]],
      ['#10', []],
    ])
    expect(calls).toHaveLength(1)
  })

  it('takes one more request per further page of loaded tickets, not one per ticket', async () => {
    const { tracker, calls } = fakeGh((args) =>
      args.includes('after=page-2')
        ? response({ linked: connection([issueNode(14, [pr(15, 'MERGED')])], 'page-3') })
        : response({
            issues: connection([]),
            linked: connection([issueNode(9, []), issueNode(10, [])], 'page-2'),
          }),
    )

    const changes = await tracker.fetchChanges?.('/workspace', SINCE, 3)

    expect(changes?.linkedPullRequests?.get('#14')).toEqual([linked(15, 'merged')])
    expect(changes?.linkedPullRequests?.size).toBe(3)
    expect(calls).toHaveLength(2)
  })
})
