/**
 * GitHub 工单后端：通过注入的 {@link CommandRunner} 调用 `git` 与 `gh`，
 * 把输出映射成 core 的工单模型。远端解析复用 core，只接受 `github.com`。
 *
 * 列表走 GraphQL 按游标取页：一次取一页，`nextCursor` 交给宿主按需追加；
 * 对已确认完成且可编辑的工单，同步时清理待处理标签。
 */
import type {
  CommandRunner,
  SnapshotPage,
  Ticket,
  Tracker,
  TrackerChanges,
  TrackerSnapshot,
} from '../../core/ticket.ts'
import { TrackerError } from '../../core/tracker-error.ts'
import { TRACKER_LABELS, TRIAGE_LABELS } from '../../protocol/labels.ts'
import { deleteGithubTicket, readGithubDeletePermission } from './delete.ts'
import { applyGithubChanges, editIssue, readGithubDetail } from './detail.ts'
import {
  GITHUB_LINKED_PULL_REQUEST_FIELDS,
  GITHUB_USER_FIELDS,
  parseIssueChangesGraphql,
  parseIssueGraphql,
  parseLinkedGraphql,
  type GithubListTicket,
  type ParsedChanges,
  type ParsedIssues,
  type ParsedLinkedPage,
} from './graphql.ts'
import { readRelationships } from './relationships.ts'
import { readGithubOptions } from './options.ts'
import {
  callGh,
  openRepository,
  repositoryLabel,
  type GithubRepository,
  type GithubRepositoryDeps,
} from './shared.ts'

/** GitHub 后端依赖。 */
export interface GithubTrackerDeps extends GithubRepositoryDeps {
  readonly now: () => number
  /** 单页票数上限；GitHub GraphQL 的 `first` 最大为 100。 */
  readonly limit?: number
}

const DEFAULT_LIMIT = 100

/**
 * 工单节点字段。列表与增量查询共用一份：
 * 增量必须覆盖与全量相同的工单字段，只有时间窗口不同。
 */
const ISSUE_NODES = `nodes {
        number
        title
        bodyText
        state
        stateReason
        viewerCanLabel
        url
        createdAt
        updatedAt
        closedAt
        comments { totalCount }
        labels(first: 50) { nodes { name } }
        author { ${GITHUB_USER_FIELDS} }
        assignees(first: 10) { nodes { ${GITHUB_USER_FIELDS} } }
        issueDependenciesSummary { blockedBy }
        subIssuesSummary { total }
        parent { number repository { nameWithOwner } }
        ${GITHUB_LINKED_PULL_REQUEST_FIELDS}
      }`

const ISSUE_QUERY = `query ($owner: String!, $name: String!, $limit: Int!, $after: String) {
  viewer { login }
  repository(owner: $owner, name: $name) {
    nameWithOwner
    latest: issues(first: 1, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes { updatedAt }
    }
    issues(first: $limit, after: $after, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      pageInfo { hasNextPage endCursor }
      ${ISSUE_NODES}
    }
  }
}`

/**
 * Linked pull requests and open blocker counts of the loaded tickets, in the list's order. Linking a
 * pull request or closing a blocker does not move the issue's `updatedAt`, so the `since` window
 * cannot see it.
 */
const LINKED_SELECTION = `pageInfo { hasNextPage endCursor }
      nodes { number issueDependenciesSummary { blockedBy } ${GITHUB_LINKED_PULL_REQUEST_FIELDS} }`

const LINKED_QUERY = `query ($owner: String!, $name: String!, $limit: Int!, $after: String!) {
  repository(owner: $owner, name: $name) {
    linked: issues(first: $limit, after: $after, orderBy: { field: UPDATED_AT, direction: DESC }) {
      ${LINKED_SELECTION}
    }
  }
}`

/**
 * 增量查询：在列表查询上加更新时间过滤。
 *
 * `IssueFilters.since` 的语义是「更新时间在该时刻或之后」，边界含在内；
 * 远端时钟偏移与最终一致性仍可能让边界上的票漏掉，所以宿主会向前重叠一段时间。
 * `repositoryTotal` 是另一份未过滤的连接：带过滤的 `totalCount` 只是
 * 「这次变更了多少张票」，不能当仓库总数用。
 */
const CHANGES_QUERY = `query ($owner: String!, $name: String!, $limit: Int!, $since: DateTime!) {
  viewer { login }
  repository(owner: $owner, name: $name) {
    nameWithOwner
    repositoryTotal: issues(first: 1) { totalCount }
    latest: issues(first: 1, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes { updatedAt }
    }
    issues(first: $limit, orderBy: { field: UPDATED_AT, direction: DESC }, filterBy: { since: $since }) {
      pageInfo { hasNextPage }
      ${ISSUE_NODES}
    }
    linked: issues(first: $limit, orderBy: { field: UPDATED_AT, direction: DESC }) {
      ${LINKED_SELECTION}
    }
  }
}`

/**
 * 创建 GitHub 工单后端。
 * @param deps - 命令执行器、时钟与可选的拉取上限。
 * @returns 满足 core `Tracker` 契约的后端。
 */
export function createGithubTracker(deps: GithubTrackerDeps): Tracker {
  const cleanup = createLabelCleanup()
  const limit = normalizeLimit(deps.limit ?? DEFAULT_LIMIT)

  return {
    async fetchSnapshot(workspaceRoot: string, page?: SnapshotPage): Promise<TrackerSnapshot> {
      const { repository, run } = await openRepository(deps, workspaceRoot)
      const tickets = await readTickets(run, workspaceRoot, repository, limit, page?.cursor)
      const nextCursor = tickets.nextCursor

      return {
        repository: repositoryLabel(repository),
        fetchedAt: deps.now(),
        loaded: tickets.tickets.length,
        total: tickets.total,
        tickets: await cleanup(run, workspaceRoot, repository, tickets.tickets),
        viewer: tickets.viewer,
        // GitHub 的子工单是原生父子关系。
        hierarchy: 'native',
        revision: tickets.revision,
        // 还有下一页时给出游标；这份快照只覆盖到这一页。
        ...(nextCursor === undefined ? {} : { nextCursor }),
      }
    },

    async fetchChanges(
      workspaceRoot: string,
      since: number,
      loaded = 0,
    ): Promise<TrackerChanges> {
      const { repository, run } = await openRepository(deps, workspaceRoot)
      const changes = await readChanges(run, workspaceRoot, repository, limit, since)
      // Changed tickets move to the top and push loaded ones down by as many places.
      const reread =
        changes.linked === undefined || changes.truncated
          ? undefined
          : await readLinkedPages(
              run,
              workspaceRoot,
              repository,
              limit,
              changes.linked,
              loaded + changes.tickets.length,
            )

      return {
        ...reread,
        tickets: await cleanup(run, workspaceRoot, repository, changes.tickets),
        truncated: changes.truncated,
        viewer: changes.viewer,
        hierarchy: 'native',
        revision: changes.revision,
        ...(changes.total === undefined ? {} : { total: changes.total }),
      }
    },

    fetchDetail: (workspaceRoot, reference) => readGithubDetail(deps, workspaceRoot, reference),
    fetchRelationships: (root, number) => readRelationships(deps, root, number),

    updateTicket: (workspaceRoot, reference, patch) =>
      applyGithubChanges(deps, workspaceRoot, reference, patch),

    fetchOptions: (workspaceRoot) => readGithubOptions(deps, workspaceRoot),

    canDeleteTickets: (workspaceRoot) => readGithubDeletePermission(deps, workspaceRoot),

    deleteTicket: (workspaceRoot, reference) => deleteGithubTicket(deps, workspaceRoot, reference),
  }
}

async function readTickets(
  run: CommandRunner,
  workspaceRoot: string,
  repository: GithubRepository,
  limit: number,
  cursor: string | undefined,
): Promise<ParsedIssues> {
  const args = [
    'api',
    'graphql',
    '-f',
    `query=${ISSUE_QUERY}`,
    '-f',
    `owner=${repository.owner}`,
    '-f',
    `name=${repository.name}`,
    '-F',
    `limit=${String(limit)}`,
    ...(cursor === undefined ? [] : ['-f', `after=${cursor}`]),
  ]

  return parseIssueGraphql(await callGh(run, workspaceRoot, args))
}

/**
 * 读取某个时刻之后变更过的工单。
 *
 * 与列表查询共用同一份 GraphQL 字段与过滤条件（工单连接本身已经排除 PR），
 * 只多一个更新时间窗口；窗口起点是毫秒时间戳，转成 GitHub 认的 ISO 8601。
 */
async function readChanges(
  run: CommandRunner,
  workspaceRoot: string,
  repository: GithubRepository,
  limit: number,
  since: number,
): Promise<ParsedChanges> {
  if (!Number.isFinite(since)) {
    throw new TrackerError('fetch-failed', { id: 'error.badSince' })
  }

  const args = [
    'api',
    'graphql',
    '-f',
    `query=${CHANGES_QUERY}`,
    '-f',
    `owner=${repository.owner}`,
    '-f',
    `name=${repository.name}`,
    '-F',
    `limit=${String(limit)}`,
    '-f',
    `since=${new Date(since).toISOString()}`,
  ]

  return parseIssueChangesGraphql(await callGh(run, workspaceRoot, args))
}

/** Follows the `linked` pages until `wanted` tickets are covered: one request per page. */
async function readLinkedPages(
  run: CommandRunner,
  workspaceRoot: string,
  repository: GithubRepository,
  limit: number,
  first: ParsedLinkedPage,
  wanted: number,
): Promise<Required<Pick<TrackerChanges, 'linkedPullRequests' | 'openBlockers'>>> {
  const links = new Map(first.links)
  const openBlockers = new Map(first.openBlockers)
  let cursor = first.nextCursor
  while (cursor !== undefined && links.size < wanted) {
    const page = parseLinkedGraphql(
      await callGh(run, workspaceRoot, [
        'api',
        'graphql',
        '-f',
        `query=${LINKED_QUERY}`,
        '-f',
        `owner=${repository.owner}`,
        '-f',
        `name=${repository.name}`,
        '-F',
        `limit=${String(limit)}`,
        '-f',
        `after=${cursor}`,
      ]),
    )
    for (const [ref, pullRequests] of page.links) links.set(ref, pullRequests)
    for (const [ref, count] of page.openBlockers) openBlockers.set(ref, count)
    // A cursor that does not advance would repeat the same page forever.
    cursor = page.nextCursor === cursor ? undefined : page.nextCursor
  }
  return { linkedPullRequests: links, openBlockers }
}

function normalizeLimit(limit: number): number {
  if (!Number.isFinite(limit)) return DEFAULT_LIMIT
  return Math.max(1, Math.min(Math.trunc(limit), DEFAULT_LIMIT))
}

function createLabelCleanup() {
  const pending = new Map<string, Promise<void>>()
  const active = new Set(TRIAGE_LABELS.filter(label => label !== TRACKER_LABELS.wontfix))

  return async (
    run: CommandRunner,
    root: string,
    repository: GithubRepository,
    rows: readonly GithubListTicket[],
  ) => {
    const repo = repositoryLabel(repository)
    const tickets: Ticket[] = []
    const jobs: Array<() => Promise<void>> = []
    for (const { canCleanCompletedLabels, ...ticket } of rows) {
      const index = tickets.push(ticket) - 1
      const number = ticket.number
      if (!canCleanCompletedLabels || number === null || ticket.labels.includes(TRACKER_LABELS.wontfix)) continue
      const remove = ticket.labels.filter(label => active.has(label))
      if (remove.length === 0) continue

      jobs.push(async () => {
        const key = JSON.stringify([repo, number, ticket.updatedAt, remove])
        let edit = pending.get(key)
        if (!edit) {
          edit = editIssue(run, root, number, ['--repo', repo],
            remove.flatMap(label => ['--remove-label', label]),
          ).finally(() => pending.delete(key))
          pending.set(key, edit)
        }
        try {
          await edit
          tickets[index] = { ...ticket, labels: ticket.labels.filter(label => !active.has(label)) }
        } catch {
          // Keep the remote labels visible. A later fresh response can retry the edit.
        }
      })
    }

    // Bound the number of concurrent gh processes when loading historical pages.
    for (let i = 0; i < jobs.length; i += 4) {
      await Promise.all(jobs.slice(i, i + 4).map(job => job()))
    }
    return tickets
  }
}
