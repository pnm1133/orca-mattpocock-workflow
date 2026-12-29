import { isRecord } from '../../core/json.ts'
import type { CommandRunner } from '../../core/ticket.ts'
import { CommandError, TrackerError } from '../../core/tracker-error.ts'
import type { RelationshipEdge, RelationshipNode, RelationshipReason, TicketRelationships } from '../../protocol/tracker.ts'
import { mapGhError, openRepository, repositoryLabel, type GithubRepositoryDeps } from './shared.ts'

const fields = 'number title state repository { nameWithOwner }'
const connections = ['subIssues', 'blockedBy', 'blocking'] as const

function endpoint(value: unknown, repo: string) {
  if (!isRecord(value) || !isRecord(value.repository)) return
  const name = value.repository.nameWithOwner
  const n = value.number
  if (typeof name !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(name) ||
      typeof n !== 'number' || !Number.isInteger(n) || n <= 0 || n > 2147483647) return
  const local = name.toLowerCase() === repo.toLowerCase()
  const ref = (local ? '' : name.toLowerCase()) + '#' + n
  const node: RelationshipNode | undefined = typeof value.title === 'string' &&
    (value.state === 'OPEN' || value.state === 'CLOSED')
    ? { ref, title: value.title, state: value.state === 'OPEN' ? 'open' : 'closed' }
    : undefined
  return { ref, local, n, node }
}

export async function readRelationships(
  deps: GithubRepositoryDeps, root: string, start: number,
): Promise<TicketRelationships> {
  const { repository, run } = await openRepository(deps, root)
  const repo = repositoryLabel(repository)
  const startRef = '#' + start
  const nodes = new Map<string, RelationshipNode>()
  const edges = new Map<string, RelationshipEdge>()
  const reasons = new Set<RelationshipReason>()
  const unresolved = new Set<string>()
  const queue = [start]
  const seen = new Set(queue)

  function link(current: string, field: 'parent' | Connection, value: unknown) {
    const target = endpoint(value, repo)
    if (!target) {
      reasons.add('unavailable')
      return
    }
    const incoming = field === 'parent' || field === 'blockedBy'
    const kind = field === 'parent' || field === 'subIssues' ? 'parent' : 'blocks'
    const from = incoming ? target.ref : current
    const to = incoming ? current : target.ref
    edges.set([kind, from, to].join(' '), { kind, from, to })
    if (!target.local || !target.node) {
      reasons.add(target.local ? 'unavailable' : 'external')
      unresolved.add(target.ref)
    } else if (!seen.has(target.n)) {
      seen.add(target.n)
      nodes.set(target.ref, target.node)
      queue.push(target.n)
    }
  }

  async function expand(number: number) {
    const ref = '#' + number
    const cursors = new Map<Connection, Set<string>>()
    for (const key of connections) cursors.set(key, new Set())
    let first = true
    while (cursors.size) {
      const query = buildQuery(first, cursors)
      const args = ['api', 'graphql', '-f', 'query=' + query,
        '-f', 'owner=' + repository.owner, '-f', 'name=' + repository.name, '-F', 'number=' + number]
      const { issue, failure } = await readPage(run, root, args, reasons)
      const node = endpoint(issue, repo)?.node
      if (!issue || !node || node.ref !== ref) {
        if (first && number === start) throw failure ?? mapGhError(undefined)
        reasons.add(first ? 'unavailable' : 'truncated')
        return
      }
      nodes.set(ref, node)
      if (first && issue.parent !== null) link(ref, 'parent', issue.parent)
      first = false
      for (const [key, history] of cursors) {
        const page = isRecord(issue[key]) ? issue[key] : undefined
        if (Array.isArray(page?.nodes)) {
          for (const value of page.nodes) link(ref, key, value)
        } else reasons.add('truncated')
        const info = isRecord(page?.pageInfo) ? page.pageInfo : undefined
        const cursor = info?.endCursor
        if (info?.hasNextPage === true && typeof cursor === 'string' && cursor && !history.has(cursor)) {
          history.add(cursor)
        } else {
          if (info?.hasNextPage !== false) reasons.add('truncated')
          cursors.delete(key)
        }
      }
    }
  }

  for (let i = 0; i < queue.length;) {
    const batch = queue.slice(i, i + 4)
    i += batch.length
    await Promise.all(batch.map(expand))
  }
  return {
    startRef, nodes: [...nodes.values()], edges: [...edges.values()],
    unresolvedRefs: [...unresolved].filter(ref => !nodes.has(ref)),
    coverage: { status: reasons.size ? 'partial' : 'complete', reasons: [...reasons] },
  }
}

type Connection = typeof connections[number]

function buildQuery(first: boolean, cursors: Map<Connection, Set<string>>) {
  const selection = Array.from(cursors, ([key, history]) => {
    const cursor = history.size ? Array.from(history).at(-1) : undefined
    const after = cursor ? ', after:' + JSON.stringify(cursor) : ''
    return `${key}(first:100${after}) { nodes { ${fields} } pageInfo { hasNextPage endCursor } }`
  })
  return `query($owner:String!, $name:String!, $number:Int!) {
    repository(owner:$owner, name:$name) { issue(number:$number) {
      ${fields} ${first ? 'parent { ' + fields + ' }' : ''} ${selection.join(' ')}
    } }
  }`
}

function reasonFor(message: string): RelationshipReason {
  if (/rate[_ -]?limit|HTTP 429/i.test(message)) return 'rate-limited'
  if (/forbidden|denied|unauth|not accessible|HTTP 40[13]|bad credentials/i.test(message)) return 'denied'
  if (/not[_ -]?found/i.test(message)) return 'unavailable'
  return 'truncated'
}

// gh can exit nonzero while stdout still contains usable GraphQL fields.
async function readPage(
  run: CommandRunner, root: string, args: string[], reasons: Set<RelationshipReason>,
): Promise<{ issue: Record<string, unknown> | undefined; failure: TrackerError | undefined }> {
  let raw: string
  let failure: TrackerError | undefined
  try {
    raw = (await run('gh', args, { cwd: root })).stdout
  } catch (error) {
    failure = mapGhError(error)
    raw = error instanceof CommandError ? error.stdout : ''
    if (error instanceof CommandError && error.stderr) reasons.add(reasonFor(error.stderr))
    else reasons.add('truncated')
  }
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return { issue: undefined, failure: failure ?? mapGhError(undefined) }
  }
  const errors = isRecord(body) && Array.isArray(body.errors) ? body.errors : []
  const codes = errors.map(error => reasonFor(JSON.stringify(error)))
  for (const code of codes) reasons.add(code)
  const data = isRecord(body) ? body.data : undefined
  const repo = isRecord(data) ? data.repository : undefined
  const issue = isRecord(repo) ? repo.issue : undefined
  if (issue === null && ((!failure && !codes.length) ||
      (codes.length && codes.every(code => code === 'unavailable')))) {
    failure = new TrackerError('ticket-not-found', { id: 'error.ticket-not-found' })
  }
  return { issue: isRecord(issue) ? issue : undefined, failure }
}
