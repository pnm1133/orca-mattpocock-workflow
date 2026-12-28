import { expect, it } from 'vitest'
import { CommandError } from '../../core/tracker-error.ts'
import type { CommandRunner } from '../../core/ticket.ts'
import { createGithubTracker } from './tracker.ts'

function node(number: number, nameWithOwner = 'Owner/Repo') {
  return { number, repository: { nameWithOwner }, title: 'Issue ' + number, state: number === 5 ? 'CLOSED' : 'OPEN' }
}

function page(numbers: number[], endCursor: string | null = null) {
  return { nodes: numbers.map(n => node(n)), pageInfo: { hasNextPage: !!endCursor, endCursor } }
}

function issue(n: number) {
  return { ...node(n), parent: null, subIssues: page([]), blockedBy: page([]), blocking: page([]) }
}

function response(value: unknown, errors: unknown[] = []) {
  return JSON.stringify({ data: { repository: { issue: value } }, errors })
}

function fixture(reply: (n: number, args: readonly string[]) => string) {
  const calls: string[][] = []
  let active = 0
  let peak = 0
  const run: CommandRunner = async (command, args, options) => {
    if (command === 'git' && args.join(' ') === 'remote -v') {
      return { stdout: 'origin\tgit@github.com:owner/repo.git (fetch)\n', stderr: '' }
    }
    calls.push([command, options?.cwd ?? '', ...args])
    peak = Math.max(peak, ++active)
    await Promise.resolve()
    active--
    const n = Number(args.find(a => a.startsWith('number='))?.slice(7))
    return { stdout: reply(n, args), stderr: '' }
  }
  const tracker = createGithubTracker({ run, now: Date.now })
  return { calls, peak: () => peak, read: (n: number) => tracker.fetchRelationships!('/repo', n) }
}

it('reads an isolated issue only on demand', async () => {
  const api = fixture(n => response(issue(n)))
  expect(api.calls).toEqual([])
  expect(await api.read(1)).toEqual({
    startRef: '#1', nodes: [{ ref: '#1', title: 'Issue 1', state: 'open' }],
    edges: [], unresolvedRefs: [], coverage: { status: 'complete', reasons: [] },
  })
  expect(api.calls).toHaveLength(1)
})

it.each([1, 2, 3, 4, 5, 6])('finds the same workflow from #%i', async start => {
  const api = fixture((n, args) => {
    const query = args.join(' ')
    const base = issue(n)
    if (n === 1) {
      if (query.includes('children-next')) return response({ ...node(1), subIssues: page([4]) })
      if (query.includes('blocks-next')) return response({ ...node(1), blocking: page([2]), subIssues: page([3], 'children-next') })
      return response({ ...base, subIssues: page([2], 'children-first'), blocking: page([], 'blocks-next') })
    }
    const parent = node(n === 5 ? 6 : 1)
    if (n === 2) return response({ ...base, parent, blockedBy: page([1, 4]), blocking: page([3]) })
    if (n === 3) return response({ ...base, parent, blockedBy: page([2, 5]), blocking: page([4]) })
    if (n === 4) return response({ ...base, parent, blockedBy: page([3]), blocking: page([2]) })
    if (n === 5) return response({ ...base, parent, blocking: page([3]) })
    return response({ ...base, subIssues: page([5]) })
  })
  const graph = await api.read(start)
  expect(graph.coverage.status).toBe('complete')
  expect(graph.nodes.map(n => n.ref).sort()).toEqual(['#1', '#2', '#3', '#4', '#5', '#6'])
  expect(graph.nodes.find(n => n.ref === '#5')?.state).toBe('closed')
  expect(graph.edges.map(e => [e.kind, e.from, e.to].join(' ')).sort()).toEqual([
    'blocks #1 #2', 'blocks #2 #3', 'blocks #3 #4', 'blocks #4 #2', 'blocks #5 #3',
    'parent #1 #2', 'parent #1 #3', 'parent #1 #4', 'parent #6 #5',
  ])
  expect(api.calls).toHaveLength(8)
  for (const call of api.calls) {
    expect(call.slice(0, 4)).toEqual(['gh', '/repo', 'api', 'graphql'])
    expect(call.join(' ')).not.toMatch(/mutation|issues\(/)
  }
  expect(api.calls.find(c => c.join(' ').includes('children-next'))?.join(' ')).not.toMatch(/blockedBy|blocking|parent/)
})

it('bounds concurrent reads across a wide branch', async () => {
  const api = fixture(n => response(n === 1 ? { ...issue(1), subIssues: page([2,3,4,5,6,7,8]) } : issue(n)))
  expect((await api.read(1)).nodes).toHaveLength(8)
  expect(api.peak()).toBeLessThanOrEqual(4)
})

it('keeps known edges from rejected gh output and stops at foreign and missing refs', async () => {
  const api = fixture(n => {
    if (n === 2) throw new CommandError('failed', 'gh', 'API rate limit exceeded')
    const data = { ...issue(1), parent: node(1, 'outside/repo'), blockedBy: null,
      blocking: { ...page([2]), nodes: [node(2), { number: 3, repository: node(3).repository }] } }
    throw new CommandError('failed', 'gh', 'Forbidden', 1, response(data, [{ type: 'FORBIDDEN' }]))
  })
  const graph = await api.read(1)
  expect(api.calls).toHaveLength(2)
  expect(graph.nodes.map(n => n.ref)).toEqual(['#1', '#2'])
  expect([...graph.unresolvedRefs].sort()).toEqual(['#3', 'outside/repo#1'])
  expect(graph.edges).toContainEqual({ kind: 'parent', from: 'outside/repo#1', to: '#1' })
  expect(graph.edges).toContainEqual({ kind: 'blocks', from: '#1', to: '#3' })
  expect(graph.coverage.status).toBe('partial')
  expect(graph.coverage.reasons).toEqual(expect.arrayContaining(['denied', 'external', 'rate-limited', 'unavailable']))
})

it('stops a repeated cursor and retains links on a failed independent page', async () => {
  const api = fixture((n, args) => {
    if (n !== 1) return response(issue(n))
    if (args.join(' ').includes('next')) {
      return response({ ...node(1), blocking: null, subIssues: page([2], 'next') }, [{ type: 'RATE_LIMITED' }])
    }
    return response({ ...issue(1), subIssues: page([], 'next'), blocking: page([], 'other') })
  })
  const graph = await api.read(1)
  expect(api.calls).toHaveLength(3)
  expect(graph.coverage.reasons).toEqual(expect.arrayContaining(['truncated', 'rate-limited']))
  expect(graph.unresolvedRefs).toEqual([])
  expect(graph.edges).toEqual([{ kind: 'parent', from: '#1', to: '#2' }])
})

it('distinguishes a missing start from total denial', async () => {
  await expect(fixture(() => response(null)).read(1)).rejects.toMatchObject({ code: 'ticket-not-found' })
  await expect(fixture(() => response(null, [{ type: 'FORBIDDEN' }])).read(1))
    .rejects.toMatchObject({ code: 'fetch-failed' })
})

it('marks an interrupted page partial even when gh returned a usable body', async () => {
  const api = fixture(n => { throw new CommandError('timeout', 'timeout', '', null, response(issue(n))) })
  expect((await api.read(1)).coverage).toEqual({ status: 'partial', reasons: ['truncated'] })
})
