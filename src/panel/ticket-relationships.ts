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
  const ports = new Map<string, { edge: RelationshipEdge; side: 'from' | 'to'; index: number }[]>()
  edges.forEach((edge, index) => {
    for (const side of ['from', 'to'] as const) {
      const group = ports.get(edge[side]) ?? []
      group.push({ edge, index, side })
      ports.set(edge[side], group)
    }
  })
  const nodes = [...distance]
    .sort(([a, x], [b, y]) => x - y || a.localeCompare(b, 'en', { numeric: true }))
    .map(([ref]) => ({ ref, ticket: rows.get(ref), ports: ports.get(ref) ?? [] }))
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
