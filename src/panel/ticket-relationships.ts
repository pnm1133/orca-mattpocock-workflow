import type {
  RelationshipEdge,
  RelationshipNode,
  TicketRelationships,
  WorkspaceSnapshot,
} from '../protocol/tracker.ts'

function snapshotEdges(snapshot: WorkspaceSnapshot): RelationshipEdge[] {
  const edges: RelationshipEdge[] = []
  for (const { ref, parent, blockedBy } of snapshot.tickets) {
    if (parent) edges.push({ kind: 'parent', from: parent, to: ref })
    for (const from of blockedBy ?? []) edges.push({ kind: 'blocks', from, to: ref })
  }
  return edges
}

export interface RelationshipLine {
  kind: RelationshipEdge['kind']
  /** True for outgoing links (Children, Blocks), false for incoming (Parent, Blocked by). */
  out: boolean
  refs: string[]
  /** Indexes into the projected `edges` that this line describes. */
  edges: number[]
}

/**
 * Blockers and parents come before the tickets they block or contain. Ties go by ref. When a
 * cycle leaves no free ticket, the one with the fewest unmet links goes next, so every ticket
 * appears once and the result does not depend on input order.
 */
function dependencyOrder(
  refs: string[],
  edges: RelationshipEdge[],
  byRef: (a: string, b: string) => number,
) {
  const waiting = new Map(refs.map((ref) => [ref, 0]))
  for (const { from, to } of edges) if (from !== to) waiting.set(to, (waiting.get(to) ?? 0) + 1)
  const order: string[] = []
  while (waiting.size) {
    const next = [...waiting].sort(([a, x], [b, y]) => x - y || byRef(a, b))[0]![0]
    waiting.delete(next)
    order.push(next)
    for (const { from, to } of edges)
      if (from === next && to !== next && waiting.has(to)) waiting.set(to, waiting.get(to)! - 1)
  }
  return order
}

export function projectRelationships(
  snapshot: WorkspaceSnapshot,
  start: string,
  remote?: TicketRelationships,
) {
  const missing = new Set(remote?.unresolvedRefs)
  const rows = new Map<string, RelationshipNode>()
  for (const row of remote?.nodes ?? snapshot.tickets) {
    if (
      !missing.has(row.ref) &&
      ((!remote && snapshot.backend === 'markdown') || /^#[1-9]\d*$/.test(row.ref))
    )
      rows.set(row.ref, row)
  }
  const adjacent = new Map<string, RelationshipEdge[]>()
  for (const edge of remote?.edges ?? snapshotEdges(snapshot)) {
    for (const ref of [edge.from, edge.to]) {
      const group = adjacent.get(ref) ?? []
      group.push(edge)
      adjacent.set(ref, group)
    }
  }
  const links = new Map<string, RelationshipEdge>()
  const distance = new Map([[start, 0]])
  // Map iteration visits new entries in insertion order, forming a breadth-first queue.
  for (const [ref, depth] of distance) {
    if (!rows.has(ref)) continue
    for (const edge of adjacent.get(ref) ?? []) {
      links.set(JSON.stringify([edge.kind, edge.from, edge.to]), edge)
      const next = edge.from === ref ? edge.to : edge.from
      if (!distance.has(next)) distance.set(next, depth + 1)
    }
  }
  const edges = [...links.values()]
  const byRef = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true })
  const lines = new Map<string, RelationshipLine[]>()
  edges.forEach((edge, index) => {
    for (const out of [true, false]) {
      const [ref, other] = out ? [edge.from, edge.to] : [edge.to, edge.from]
      const group = lines.get(ref) ?? []
      let line = group.find((l) => l.kind === edge.kind && l.out === out)
      if (!line) group.push((line = { kind: edge.kind, out, refs: [], edges: [] }))
      if (!line.refs.includes(other)) line.refs.push(other)
      line.edges.push(index)
      lines.set(ref, group)
    }
  })
  // Incoming links first (Parent, Blocked by), then outgoing (Children, Blocks).
  const rank = (l: RelationshipLine) => Number(l.out) * 2 + Number(l.kind === 'blocks')
  for (const group of lines.values()) {
    group.sort((a, b) => rank(a) - rank(b))
    for (const line of group) line.refs.sort(byRef)
  }
  const nodes = dependencyOrder(
    [...distance.keys()],
    edges,
    byRef,
  ).map((ref) => ({ ref, ticket: rows.get(ref), lines: lines.get(ref) ?? [] }))
  const pending = !remote && !snapshot.blockersFinalized
  // Remote snapshot adapters skip closed issues and may only resolve counts.
  const skipsClosed = snapshot.backend === 'gitlab' || snapshot.backend === 'gitea'
  const unknown =
    !remote &&
    snapshot.tickets.some(
      (t) =>
        t.blockedBy === undefined ||
        t.openBlockers > new Set(t.blockedBy).size ||
        (skipsClosed && t.state === 'closed' && t.blockedBy.length === 0),
    )
  const partial =
    (remote
      ? remote.coverage.status === 'partial'
      : snapshot.hasMore || snapshot.loaded < snapshot.total || unknown || pending) ||
    nodes.some((n) => !n.ticket)
  return { nodes, edges, partial, pending, unknown }
}
