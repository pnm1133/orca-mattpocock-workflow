/** Pure geometry for the Relationships diagram connectors. */
export const LANE_PITCH = 8
export const MAX_SPACED_LANES = 6
// Room for the turns and arrowheads next to the cards, plus the outer edge.
export const GUTTER_RESERVE = 18
const LANE_MARGIN = 6

/**
 * Gives each vertical span a lane. Spans that overlap (or sit closer than the arrowhead) get
 * different lanes; spans that do not overlap share one. Lane 0 is the closest to the cards.
 */
export function assignLanes(spans: readonly (readonly [number, number])[]) {
  const ends: number[] = []
  const lane = new Array<number>(spans.length).fill(0)
  const order = spans
    .map((span, i) => ({ start: Math.min(...span), end: Math.max(...span), i }))
    .sort((a, b) => a.start - b.start || a.end - b.end || a.i - b.i)
  for (const { start, end, i } of order) {
    let at = ends.findIndex((last) => last + LANE_MARGIN < start)
    if (at < 0) at = ends.length
    ends[at] = end
    lane[i] = at
  }
  return { lane, count: ends.length }
}

/** Distance between lanes: 8px up to 6 overlapping edges, then shared evenly. */
export function lanePitch(count: number, width: number) {
  if (count <= 1) return 0
  return Math.min(LANE_PITCH, Math.max(0, width) / (count - 1))
}

export interface ConnectorPlan {
  /** Edges between neighbouring cards: drawn in the gap, `gap` is the upper card's index. */
  short: { edge: number; gap: number; slot: number }[]
  /** Edges that skip cards: drawn in the left gutter. */
  long: number[]
  /** Upper bound of overlapping gutter edges, used to size the gutter before measuring. */
  gutterLanes: number
}

export function planConnectors(
  edges: readonly { from: string; to: string }[],
  order: readonly string[],
): ConnectorPlan {
  const at = new Map(order.map((ref, i) => [ref, i]))
  const short: ConnectorPlan['short'] = []
  const long: number[] = []
  const slots = new Map<number, number>()
  edges.forEach((e, edge) => {
    const a = at.get(e.from) ?? 0
    const b = at.get(e.to) ?? 0
    if (Math.abs(a - b) === 1) {
      const gap = Math.min(a, b)
      const slot = slots.get(gap) ?? 0
      slots.set(gap, slot + 1)
      short.push({ edge, gap, slot })
    } else long.push(edge)
  })
  // Each card has an incoming row (2k) above an outgoing row (2k + 1).
  const rows = long.map((edge) => {
    const e = edges[edge]!
    return [2 * (at.get(e.from) ?? 0) + 1, 2 * (at.get(e.to) ?? 0)] as const
  })
  return { short, long, gutterLanes: assignLanes(rows).count }
}

/** Gutter width in px for the estimated lane count (0 when no edge skips a card). */
export function gutterWidth(lanes: number) {
  if (lanes === 0) return 0
  return GUTTER_RESERVE + 4 + LANE_PITCH * (Math.min(lanes, MAX_SPACED_LANES) - 1)
}
