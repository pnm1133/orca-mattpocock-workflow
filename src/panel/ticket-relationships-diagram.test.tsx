// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { render, setupDom, teardownDom } from './dom-test-support.ts'
import { makeSnapshot, makeTicket } from './ticket-detail-test-support.ts'
import { Diagram } from './ticket-relationships-diagram.tsx'
import { projectRelationships } from './ticket-relationships.ts'

beforeEach(setupDom)
afterEach(teardownDom)

it('keeps the full gutter so 6 overlapping edges stay 8px apart in a narrow panel', async () => {
  const refs = ['#1', '#2', '#3', '#4', '#5', '#6', '#7', '#8']
  const graph = projectRelationships(
    makeSnapshot({ backend: 'github', tickets: refs.map((ref) => makeTicket({ ref })) }),
    '#1',
    {
      startRef: '#1',
      nodes: refs.map((ref) => makeTicket({ ref })),
      edges: refs.slice(1).map((to) => ({ kind: 'blocks' as const, from: '#1', to })),
      unresolvedRefs: [],
      coverage: { status: 'complete', reasons: [] },
    },
  )
  await render(<Diagram graph={graph} start="#1" onOpen={() => {}} />)
  const box = document.querySelector('svg')!.parentElement!
  expect(box.style.paddingLeft).toBe('62px')
})
