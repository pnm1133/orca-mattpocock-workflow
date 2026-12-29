import { expect, it } from 'vitest'
import { assignLanes, gutterWidth, lanePitch, planConnectors } from './ticket-relationships-layout.ts'

it('shares a lane between spans that do not overlap and splits those that do', () => {
  expect(assignLanes([[0, 10], [40, 60], [5, 50]])).toEqual({ lane: [0, 0, 1], count: 2 })
  expect(assignLanes([[10, 0], [4, 20]]).count).toBe(2)
  expect(assignLanes([]).count).toBe(0)
})

it('keeps 8px between up to 6 overlapping lanes, then shrinks evenly', () => {
  expect(lanePitch(1, 40)).toBe(0)
  expect(lanePitch(6, 60)).toBe(8)
  expect(lanePitch(11, 60)).toBe(6)
  expect(lanePitch(3, 0)).toBe(0)
})

it('puts edges between neighbouring cards in the gap and the rest in the gutter', () => {
  const edges = [
    { from: 'a', to: 'b' },
    { from: 'a', to: 'b' },
    { from: 'b', to: 'c' },
    { from: 'a', to: 'c' },
    { from: 'c', to: 'b' },
  ]
  const plan = planConnectors(edges, ['a', 'b', 'c'])
  expect(plan.short).toEqual([
    { edge: 0, gap: 0, slot: 0 },
    { edge: 1, gap: 0, slot: 1 },
    { edge: 2, gap: 1, slot: 0 },
    { edge: 4, gap: 1, slot: 1 },
  ])
  expect(plan.long).toEqual([3])
  expect(plan.gutterLanes).toBe(1)
  expect(gutterWidth(0)).toBe(0)
  expect(gutterWidth(6)).toBeGreaterThan(gutterWidth(1))
  expect(gutterWidth(9)).toBe(gutterWidth(6))
})
