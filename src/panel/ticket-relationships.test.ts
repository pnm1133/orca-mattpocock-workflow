import { expect, it } from 'vitest'
import type { RelationshipEdge } from '../protocol/tracker.ts'
import { makeSnapshot, makeTicket } from './ticket-detail-test-support.ts'
import { projectRelationships } from './ticket-relationships.ts'

const tickets = [
  makeTicket({ ref: '#1', title: 'Login', blockedBy: [] }),
  makeTicket({ ref: '#2', title: 'API', parent: '#1', state: 'closed', blockedBy: ['#1', '#1'] }),
  makeTicket({ ref: '#3', title: 'UI', parent: '#1', blockedBy: ['#2'] }),
  makeTicket({ ref: '#4', title: 'Test', parent: '#1', blockedBy: ['#3'] }),
  makeTicket({ ref: '#5', title: 'mentions #1' }),
]
it.each(['#1', '#2', '#3', '#4'])('follows both directions from %s', (ref) => {
  const graph = projectRelationships(makeSnapshot({ tickets }), ref)
  expect(graph.nodes.map((n) => n.ref).sort()).toEqual(['#1', '#2', '#3', '#4'])
  expect(graph.edges).toHaveLength(6)
})

it('keeps cycles and cross-branch edges, stopping at unresolved paths', () => {
  const graph = projectRelationships(
    makeSnapshot({
      backend: 'markdown',
      tickets: [
        makeTicket({ ref: 'a.md', parent: 'b.md', blockedBy: ['b.md', 'missing.md'] }),
        makeTicket({ ref: 'b.md', parent: 'a.md', blockedBy: ['c.md'] }),
        makeTicket({ ref: 'c.md', parent: 'd.md', blockedBy: [] }),
        makeTicket({ ref: 'd.md', blockedBy: [] }),
        makeTicket({ ref: 'other.md', parent: 'missing.md' }),
      ],
    }),
    'a.md',
  )
  expect(graph.nodes.map((n) => n.ref)).toEqual(['d.md', 'c.md', 'missing.md', 'b.md', 'a.md'])
  expect(graph.edges).toHaveLength(6)
  expect(graph.partial).toBe(true)
})
it('distinguishes pending and unavailable identities from known empty', () => {
  const row = makeTicket({ ref: '#1', openBlockers: 2 })
  expect(
    projectRelationships(makeSnapshot({ tickets: [row], blockersFinalized: false }), '#1'),
  ).toMatchObject({ pending: true, edges: [] })
  expect(projectRelationships(makeSnapshot({ tickets: [row] }), '#1')).toMatchObject({
    pending: false,
    unknown: true,
    partial: true,
    edges: [],
  })
  expect(
    projectRelationships(
      makeSnapshot({ tickets: [{ ...row, blockedBy: [], openBlockers: 0 }] }),
      '#1',
    ),
  ).toMatchObject({ partial: false, edges: [] })
})

it.each(['gitlab', 'gitea'] as const)('flags missing finalized identities on %s', (backend) => {
  for (const fields of [{ openBlockers: 2 }, { state: 'closed' as const }]) {
    const row = makeTicket({ ref: '#1', blockedBy: [], ...fields })
    expect(projectRelationships(makeSnapshot({ backend, tickets: [row] }), '#1')).toMatchObject({
      unknown: true,
      partial: true,
      edges: [],
    })
  }
})

const link = (from: string, to: string): RelationshipEdge => ({ kind: 'blocks', from, to })
const order = (edges: RelationshipEdge[], start: string, refs: string[]) =>
  projectRelationships(
    makeSnapshot({ backend: 'github', tickets: refs.map((ref) => makeTicket({ ref })) }),
    start,
    {
      startRef: start,
      nodes: refs.map((ref) => makeTicket({ ref })),
      edges,
      unresolvedRefs: [],
      coverage: { status: 'complete', reasons: [] },
    },
  )

it('orders blockers above blocked tickets and parents above children', () => {
  const graph = order(
    [
      link('#63', '#64'),
      link('#64', '#65'),
      link('#65', '#68'),
      link('#64', '#66'),
      link('#66', '#67'),
      link('#67', '#68'),
    ],
    '#65',
    ['#63', '#64', '#65', '#66', '#67', '#68'],
  )
  expect(graph.nodes.map((n) => n.ref)).toEqual(['#63', '#64', '#65', '#66', '#67', '#68'])
  const parent = order([{ kind: 'parent', from: '#9', to: '#2' }], '#2', ['#2', '#9'])
  expect(parent.nodes.map((n) => n.ref)).toEqual(['#9', '#2'])
})

it('keeps every ticket once and every edge in a cycle, in a stable order', () => {
  const edges = [link('#2', '#1'), link('#1', '#3'), link('#3', '#2'), link('#3', '#4')]
  const a = order(edges, '#3', ['#1', '#2', '#3', '#4'])
  const b = order([...edges].reverse(), '#3', ['#4', '#3', '#2', '#1'])
  expect(a.nodes.map((n) => n.ref).sort()).toEqual(['#1', '#2', '#3', '#4'])
  expect(a.edges).toHaveLength(4)
  expect(b.nodes.map((n) => n.ref)).toEqual(a.nodes.map((n) => n.ref))
})

it('lists incoming links before outgoing ones and merges equal labels', () => {
  const graph = order(
    [link('#1', '#3'), link('#2', '#3'), link('#3', '#5'), link('#3', '#4')],
    '#3',
    ['#1', '#2', '#3', '#4', '#5'],
  )
  const node = graph.nodes.find((n) => n.ref === '#3')!
  expect(node.lines.map((l) => [l.kind, l.out, l.refs])).toEqual([
    ['blocks', false, ['#1', '#2']],
    ['blocks', true, ['#4', '#5']],
  ])
  const mixed = order(
    [
      { kind: 'parent', from: '#8', to: '#3' },
      { kind: 'parent', from: '#3', to: '#9' },
      link('#7', '#3'),
      link('#3', '#6'),
    ],
    '#3',
    ['#3', '#6', '#7', '#8', '#9'],
  )
  expect(
    mixed.nodes.find((n) => n.ref === '#3')!.lines.map((l) => [l.kind, l.out]),
  ).toEqual([
    ['parent', false],
    ['blocks', false],
    ['parent', true],
    ['blocks', true],
  ])
})

it('breaks a cycle only inside the cycle, never above an unmet outside blocker', () => {
  const graph = order(
    [link('#2', '#3'), link('#3', '#2'), link('#2', '#1')],
    '#2',
    ['#1', '#2', '#3'],
  )
  expect(graph.nodes.map((n) => n.ref)).toEqual(['#2', '#3', '#1'])
})
