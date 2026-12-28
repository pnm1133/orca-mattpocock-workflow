import { expect, it } from 'vitest'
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
  expect(graph.nodes[0]?.ref).toBe(ref)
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
  expect(graph.nodes.map((n) => n.ref)).toEqual(['a.md', 'b.md', 'missing.md', 'c.md', 'd.md'])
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
