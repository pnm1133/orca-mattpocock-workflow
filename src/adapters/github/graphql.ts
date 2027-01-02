/**
 * 解析 `gh api graphql` 的工单输出。输入是录制或真实的 JSON 文本，
 * 不在这里发起任何请求。
 */
import { readAuthor, readAuthors, readLogin, type AuthorFields } from '../../core/author.ts'
import { plainExcerpt } from '../../core/excerpt.ts'
import { isRecord } from '../../core/json.ts'
import {
  invalidDetail,
  readOptionalString,
  readRequiredString,
  sortCommentsByTime,
} from '../../core/ticket-detail.ts'
import type {
  LinkedPullRequest,
  SourceRevision,
  Ticket,
  TicketAuthor,
  TicketComment,
  TicketState,
} from '../../core/ticket.ts'
import { missing, named, problem, ticketField } from '../../core/malformed.ts'
import { TrackerError } from '../../core/tracker-error.ts'
import type { MessageRef } from '../../protocol/message.ts'

/**
 * GraphQL 里的用户字段。列表、详情、分配人与评论作者共用这一份选择集，
 * 少写一处就会让某个位置退回首字母色块。
 */
export const GITHUB_USER_FIELDS = 'login avatarUrl ... on User { name }'

/**
 * GitHub's closing references of an issue, shared by the list, incremental and detail reads.
 * The default (`includeClosedPrs: false`) returns open and merged pull requests, despite the
 * schema description saying "open".
 */
export const GITHUB_LINKED_PULL_REQUEST_FIELDS =
  'closedByPullRequestsReferences(first: 10) { nodes { number url state isDraft } }'

/** GitHub GraphQL 用户对象里的字段名。 */
const AUTHOR_FIELDS: AuthorFields = {
  login: 'login',
  displayName: 'name',
  avatarUrl: 'avatarUrl',
}

/** Only use this permission on fresh responses, never on cached tickets. */
export interface GithubListTicket extends Ticket {
  readonly canCleanCompletedLabels?: true
}

/** 一次 GraphQL 解析的结果。 */
export interface ParsedIssues {
  readonly total: number
  readonly tickets: readonly GithubListTicket[]
  /** 当前登录用户的登录名；响应里没有时为 null。 */
  readonly viewer: string | null
  /** 这份列表对应的远端版本；响应里缺少可比较字段时为 null。 */
  readonly revision: SourceRevision | null
  /** 还有下一页时给出的游标；缺省表示这一份已经覆盖全部。 */
  readonly nextCursor?: string
}

/** 一次增量 GraphQL 解析的结果。 */
export interface ParsedChanges {
  readonly tickets: readonly GithubListTicket[]
  /**
   * 是否被单页上限截断。为 true 时这份增量不完整，
   * 宿主要退回全量重拉，不能拿它当完整结果。
   */
  readonly truncated: boolean
  /** 仓库总票数；后端给不出时缺席，宿主沿用上次的总数。 */
  readonly total?: number
  /** 当前登录用户的登录名；响应里没有时为 null。 */
  readonly viewer: string | null
  /** 增量查询拿到的远端版本；缺少 latest 连接时为 null。 */
  readonly revision: SourceRevision | null
  /** The first page of what is re-read for the loaded tickets; absent without the `linked` connection. */
  readonly linked?: ParsedLinkedPage
}

/** One page of the `linked` connection. */
export interface ParsedLinkedPage {
  readonly links: readonly (readonly [string, readonly LinkedPullRequest[]])[]
  readonly openBlockers: readonly (readonly [string, number])[]
  readonly nextCursor?: string
}

/**
 * 从 GraphQL 响应里取出总数、工单与下一页游标。
 * @param output - `gh api graphql` 的标准输出。
 * @returns 仓库总数、实际解析到的工单与下一页游标。
 * @throws {TrackerError} 输出不是 JSON、仓库不存在、工单字段不合法或缺少分页信息。
 */
export function parseIssueGraphql(output: string): ParsedIssues {
  const payload = parseJson(output, { id: 'error.notJson', params: { source: 'gh' } })
  const repository = readRepository(payload)
  const repositoryName = readRepositoryName(repository)
  const issues = readIssues(repository)

  const nodes = issues.nodes
  if (!Array.isArray(nodes)) throw invalid(problem('notArray', 'issues.nodes'))

  const tickets = nodes.map((node, index) => parseIssueNode(node, index, repositoryName))
  const total = issues.totalCount
  if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) {
    throw invalid(problem('notCount', 'issues.totalCount'))
  }

  const nextCursor = readNextCursor(issues)
  const viewer = readViewer(payload)
  // 优先用 latest 子连接：翻到第二页时本页第一条不再是全仓最新更新时间。
  const revision = readLatestRevision(repository) ?? revisionOf(total, nodes)
  return nextCursor === undefined
    ? { total, tickets, viewer, revision }
    : { total, tickets, viewer, revision, nextCursor }
}

/**
 * 解析增量 GraphQL 响应。
 *
 * 与列表解析共用同一份字段定义：增量与全量必须覆盖同一批工单，
 * 只有时间窗口不同，否则合并出来的结果不可能与全量重拉一致。
 * @param output - `gh api graphql` 的标准输出。
 * @returns 变更过的工单、是否被截断与仓库总票数。
 * @throws {TrackerError} 输出不是 JSON、仓库不存在或工单字段不合法。
 */
export function parseIssueChangesGraphql(output: string): ParsedChanges {
  const payload = parseJson(output, { id: 'error.notJson', params: { source: 'gh' } })
  const repository = readRepository(payload)
  const repositoryName = readRepositoryName(repository)
  const issues = readIssues(repository)

  const nodes = issues.nodes
  if (!Array.isArray(nodes)) throw invalid(problem('notArray', 'issues.nodes'))

  const tickets = nodes.map((node, index) => parseIssueNode(node, index, repositoryName))
  const total = readRepositoryTotal(repository)
  const linked = readLinkedPage(repository.linked)

  return {
    tickets,
    truncated: readHasNextPage(issues),
    viewer: readViewer(payload),
    revision: readLatestRevision(repository),
    ...(total === undefined ? {} : { total }),
    ...(linked === undefined ? {} : { linked }),
  }
}

/**
 * Parses a further page of the `linked` connection.
 * @param output - stdout of `gh api graphql`.
 * @throws {TrackerError} not JSON, repository not visible, or the connection is missing.
 */
export function parseLinkedGraphql(output: string): ParsedLinkedPage {
  const payload = parseJson(output, { id: 'error.notJson', params: { source: 'gh' } })
  const linked = readLinkedPage(readRepository(payload).linked)
  if (linked === undefined) throw invalid(missing(named('repository'), 'issues'))
  return linked
}

function readLinkedPage(value: unknown): ParsedLinkedPage | undefined {
  if (!isRecord(value) || !Array.isArray(value.nodes)) return undefined

  const links: (readonly [string, readonly LinkedPullRequest[]])[] = []
  const openBlockers: (readonly [string, number])[] = []
  for (const node of value.nodes) {
    if (!isRecord(node) || typeof node.number !== 'number') continue
    const ref = `#${String(node.number)}`
    links.push([ref, readLinkedPullRequests(node.closedByPullRequestsReferences)])
    openBlockers.push([ref, readOpenBlockers(node.issueDependenciesSummary)])
  }
  const nextCursor = readNextCursor(value)
  return { links, openBlockers, ...(nextCursor === undefined ? {} : { nextCursor }) }
}

/** 从 `latest` 别名连接读远端版本；没有这个连接时为 null。 */
function readLatestRevision(repository: Record<string, unknown>): SourceRevision | null {
  const latest = repository.latest
  if (!isRecord(latest)) return null
  const total = latest.totalCount
  if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) return null
  const nodes = latest.nodes
  if (!Array.isArray(nodes)) return null
  return revisionOf(total, nodes)
}

/**
 * 远端版本：总数 + 最新更新时间。总数变了（新增或删除）也一定变；
 * 它只作诊断与计数核对，刷新不靠它跳过变更窗口。
 */
function revisionOf(total: number, nodes: readonly unknown[]): SourceRevision | null {
  if (total === 0) return { id: '0:', total }
  const first = nodes[0]
  if (!isRecord(first)) return null
  const updatedAt = first.updatedAt
  if (typeof updatedAt !== 'string' || updatedAt.length === 0) return null
  return { id: `${String(total)}:${updatedAt}`, total }
}

/**
 * 列表的下一页游标。
 *
 * 列表查询固定请求 `pageInfo { hasNextPage endCursor }`；拿不到分页信息说明
 * 响应不是这份查询的结果，按数据格式错误处理——静默当成「没有下一页」
 * 会让列表永远停在第一页，正是这个接口要避免的情况。
 * @param issues - 仓库的 issues 连接。
 * @returns 下一页游标；没有下一页时 undefined。
 */
function readNextCursor(issues: Record<string, unknown>): string | undefined {
  const pageInfo = issues.pageInfo
  if (!isRecord(pageInfo)) throw invalid(missing(named('repository'), 'issues.pageInfo'))

  const hasNextPage = pageInfo.hasNextPage
  if (typeof hasNextPage !== 'boolean') {
    throw invalid(problem('notBoolean', 'issues.pageInfo.hasNextPage'))
  }
  if (!hasNextPage) return undefined

  const endCursor = pageInfo.endCursor
  if (typeof endCursor !== 'string' || endCursor.length === 0) {
    throw invalid(problem('notText', 'issues.pageInfo.endCursor'))
  }
  return endCursor
}

/**
 * 增量结果是否被单页上限截断。
 *
 * 用 GitHub 自己给的 `hasNextPage` 判断，不用「返回条数 == 上限」那种猜法：
 * 最后一页可能刚好是满页，猜法会误报成截断，让宿主白跑一次全量重拉。
 * 拿不到分页信息时按「可能不完整」处理：宿主退回全量重拉总比漏票好。
 */
function readHasNextPage(issues: Record<string, unknown>): boolean {
  const pageInfo = issues.pageInfo
  if (!isRecord(pageInfo)) return true

  const hasNextPage = pageInfo.hasNextPage
  if (typeof hasNextPage !== 'boolean') {
    throw invalid(problem('notBoolean', 'issues.pageInfo.hasNextPage'))
  }
  return hasNextPage
}

/**
 * 仓库总票数。
 *
 * 增量查询里 `issues.totalCount` 会跟着 `filterBy` 一起过滤，
 * 那是「这次窗口内变更了多少张票」，不是仓库的票数；
 * 仓库总数另取一份未过滤的连接，用它更新宿主显示的总数。
 */
function readRepositoryTotal(repository: Record<string, unknown>): number | undefined {
  const totals = repository.repositoryTotal
  if (!isRecord(totals)) return undefined

  const total = totals.totalCount
  if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) return undefined
  return total
}

function parseIssueNode(value: unknown, index: number, repository: string | undefined): GithubListTicket {
  if (!isRecord(value)) throw invalid(problem('notObject', { id: 'error.field.ticketAt', params: { n: index + 1 } }))
  const number = value.number
  if (typeof number !== 'number' || !Number.isInteger(number) || number <= 0) {
    throw invalid(problem('invalid', { id: 'error.field.numberAt', params: { n: index + 1 } }))
  }

  const title = readString(value.title, ticketField(number, named('title')))
  const state = readState(value.state, number)
  const closedAt = readClosedAt(value.closedAt, number)
  const parent = readParent(value.parent, repository)
  const subIssueCount = readSubIssueCount(value.subIssuesSummary)
  const url = readOptionalString(value.url)
  const bodyText = typeof value.bodyText === 'string' ? value.bodyText : undefined
  const excerpt = bodyText === undefined ? undefined : plainExcerpt(bodyText)
  const commentCount = readCommentTotal(value.comments)
  const linkedPullRequests = readLinkedPullRequests(value.closedByPullRequestsReferences)

  return {
    ref: `#${String(number)}`,
    number,
    title,
    state,
    ...(state === 'closed' && value.stateReason === 'COMPLETED' && value.viewerCanLabel === true
      ? { canCleanCompletedLabels: true as const }
      : {}),
    labels: readLabels(value.labels),
    author: readAuthor(value.author, AUTHOR_FIELDS),
    assignees: readUserNodes(value.assignees),
    createdAt: readString(value.createdAt, ticketField(number, named('createdAt'))),
    updatedAt: readString(value.updatedAt, ticketField(number, named('updatedAt'))),
    openBlockers: readOpenBlockers(value.issueDependenciesSummary),
    ...(closedAt === undefined ? {} : { closedAt }),
    ...(parent === undefined ? {} : { parent }),
    ...(subIssueCount === undefined ? {} : { subIssueCount }),
    ...(url === null ? {} : { url }),
    ...(excerpt === undefined ? {} : { excerpt }),
    ...(commentCount === undefined ? {} : { commentCount }),
    ...(linkedPullRequests.length === 0 ? {} : { linkedPullRequests }),
  }
}

/**
 * The `closedByPullRequestsReferences` connection. A null or malformed node is skipped. That does
 * not cover a GraphQL error such as a missing permission: `gh` then exits non-zero and the whole
 * read fails.
 */
function readLinkedPullRequests(value: unknown): readonly LinkedPullRequest[] {
  if (!isRecord(value) || !Array.isArray(value.nodes)) return []

  const pullRequests: LinkedPullRequest[] = []
  for (const node of value.nodes) {
    if (!isRecord(node)) continue
    const { number, url } = node
    const state = node.state === 'OPEN' ? 'open' : node.state === 'MERGED' ? 'merged' : undefined
    if (typeof number !== 'number' || typeof url !== 'string' || state === undefined) continue
    const draft = typeof node.isDraft === 'boolean' ? { draft: node.isDraft } : {}
    pullRequests.push({ number, url, state, ...draft })
  }
  return pullRequests
}

/**
 * 仓库的 `nameWithOwner`。父票要靠它区分同仓库与跨仓库：
 * 跨仓库父票必须保留完整引用，绝不能把裸编号误配到本仓库同号票上。
 * 响应里没有这个字段时无法安全比较，所有父级引用按缺失处理。
 */
function readRepositoryName(repository: Record<string, unknown>): string | undefined {
  const name = repository.nameWithOwner
  return typeof name === 'string' && name.length > 0 ? name : undefined
}

/**
 * 父票引用：同仓库存 `#编号`，跨仓库存 `owner/name#编号`。
 * 父票为空、字段不合法或仓库不可见时按无父级处理：层级是增强信息，
 * 不能因为它拖垮整个列表。
 */
function readParent(value: unknown, repository: string | undefined): string | undefined {
  if (repository === undefined || !isRecord(value)) return undefined

  const number = value.number
  if (typeof number !== 'number' || !Number.isInteger(number) || number <= 0) return undefined

  const parentRepository = value.repository
  if (!isRecord(parentRepository)) return undefined

  const nameWithOwner = parentRepository.nameWithOwner
  if (typeof nameWithOwner !== 'string' || nameWithOwner.length === 0) return undefined

  return nameWithOwner === repository
    ? `#${String(number)}`
    : `${nameWithOwner}#${String(number)}`
}

function readRepository(payload: unknown): Record<string, unknown> {
  if (!isRecord(payload)) throw invalid(problem('notObject', named('ghOutput')))
  const data = payload.data
  if (!isRecord(data)) throw invalid(missing(named('ghOutput'), 'data'))
  const repository = data.repository
  if (!isRecord(repository)) {
    throw new TrackerError('fetch-failed', { id: 'error.repositoryNotVisible' })
  }
  return repository
}

/**
 * 当前登录用户：GraphQL 根字段 `viewer.login`。
 * 缺失或形状不对时按没有身份处理，不让身份查询影响整张列表。
 * @param payload - 已解析的 GraphQL 响应。
 * @returns 登录名，或 null。
 */
function readViewer(payload: unknown): string | null {
  if (!isRecord(payload)) return null
  const data = payload.data
  if (!isRecord(data)) return null
  return readLogin(data.viewer, 'login')
}

function readIssues(repository: Record<string, unknown>): Record<string, unknown> {
  const issues = repository.issues
  if (!isRecord(issues)) throw invalid(missing(named('repository'), 'issues'))
  return issues
}

function readState(value: unknown, number: number): TicketState {
  const normalized = typeof value === 'string' ? value.toLowerCase() : value
  if (normalized === 'open') return 'open'
  if (normalized === 'closed') return 'closed'
  throw invalid(problem('invalid', ticketField(number, named('state'))))
}

function readLabels(value: unknown): readonly string[] {
  if (!isRecord(value)) return []
  const nodes = value.nodes
  if (!Array.isArray(nodes)) return []

  const labels: string[] = []
  for (const node of nodes) {
    if (!isRecord(node)) continue
    const name = node.name
    if (typeof name === 'string' && name.length > 0) labels.push(name)
  }
  return labels
}

/**
 * `issueDependenciesSummary.blockedBy` 是未关闭阻塞票的数量，0 表示可以开工。
 * 字段缺失时按 0 处理：没有依赖的票在 GitHub 上就是不带汇总。
 */
function readOpenBlockers(value: unknown): number {
  if (value === undefined || value === null) return 0
  if (!isRecord(value)) throw invalid(problem('notObject', 'issueDependenciesSummary'))
  const blockedBy = value.blockedBy
  if (blockedBy === undefined || blockedBy === null) return 0
  if (typeof blockedBy !== 'number' || !Number.isFinite(blockedBy) || blockedBy < 0) {
    throw invalid(problem('notCount', 'issueDependenciesSummary.blockedBy'))
  }
  return blockedBy
}

/**
 * `subIssuesSummary.total` 是子工单总数（含开闭），缺失、为 null 或畸形时省略：
 * 列表照常返回，调用方退回仅按已加载票的 `parent` 引用判断。
 */
function readSubIssueCount(value: unknown): number | undefined {
  if (!isRecord(value)) return undefined
  const total = value.total
  if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) return undefined
  return total
}

/**
 * 评论总数：缺失或形状不对时省略。评论数是悬停预览的增强信息，
 * 不值得为它让整页列表失败。
 */
function readCommentTotal(value: unknown): number | undefined {
  if (!isRecord(value)) return undefined
  const total = value.totalCount
  if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) return undefined
  return total
}

function readString(value: unknown, field: MessageRef): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw invalid(problem('notText', field))
  }
  return value
}

/**
 * 关闭时间：开放票为 null，已关闭票是 ISO 字符串。
 * @param value - GraphQL 返回的 `closedAt`。
 * @param number - 工单编号，用于错误信息。
 * @returns 关闭时间；开放票缺席。
 */
function readClosedAt(value: unknown, number: number): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string' || value.length === 0) {
    throw invalid(problem('invalid', ticketField(number, named('closedAt'))))
  }
  return value
}

function parseJson(output: string, message: MessageRef): unknown {
  try {
    return JSON.parse(output)
  } catch (error) {
    throw new TrackerError('fetch-failed', message, { cause: error })
  }
}

function invalid(reason: MessageRef): TrackerError {
  return new TrackerError('fetch-failed', { id: 'error.badTickets', params: { reason } })
}

/**
 * 详情与变更共用的工单字段。详情多一页评论，变更只需要这些当前值。
 */
export interface ParsedIssueCore {
  readonly number: number
  readonly title: string
  readonly body: string
  readonly state: TicketState
  readonly labels: readonly string[]
  readonly author: TicketAuthor | null
  readonly assignees: readonly TicketAuthor[]
  readonly url: string | null
  readonly createdAt: string
  readonly updatedAt: string
}

/** 一页详情：工单字段加这一页的评论与分页信息。 */
export interface ParsedDetailPage extends ParsedIssueCore {
  readonly comments: readonly TicketComment[]
  readonly linkedPullRequests?: readonly LinkedPullRequest[]
  readonly hasNextPage: boolean
  /** 下一页游标；没有下一页时为 null。 */
  readonly endCursor: string | null
}

/**
 * 解析只取当前值的详情响应，用于变更前读取现有标签、分配人与状态。
 * @param output - `gh api graphql` 的标准输出。
 * @returns 工单当前值。
 * @throws {TrackerError} 工单不存在、输出不是 JSON 或字段不合法。
 */
export function parseIssueCore(output: string): ParsedIssueCore {
  return readIssueCore(readIssuePayload(parseJson(output, { id: 'error.notJson', params: { source: 'gh' } })))
}

/**
 * 解析一页详情：工单字段、这一页的评论与是否还有下一页。
 * @param output - `gh api graphql` 的标准输出。
 * @returns 一页详情。
 * @throws {TrackerError} 工单不存在、输出不是 JSON 或字段不合法。
 */
export function parseIssueDetailPage(output: string): ParsedDetailPage {
  const issue = readIssuePayload(parseJson(output, { id: 'error.notJson', params: { source: 'gh' } }))
  const pageInfo = readCommentPageInfo(issue.comments)
  const linkedPullRequests = readLinkedPullRequests(issue.closedByPullRequestsReferences)

  return {
    ...readIssueCore(issue),
    ...(linkedPullRequests.length === 0 ? {} : { linkedPullRequests }),
    comments: readCommentNodes(issue.comments),
    hasNextPage: pageInfo.hasNextPage,
    endCursor: pageInfo.endCursor,
  }
}

/** 取出 `data.repository.issue`；仓库不可见与工单不存在是两种不同的结果。 */
function readIssuePayload(payload: unknown): Record<string, unknown> {
  if (!isRecord(payload)) throw invalidDetail(problem('notObject', named('ghOutput')))
  const data = payload.data
  if (!isRecord(data)) throw invalidDetail(missing(named('ghOutput'), 'data'))
  const repository = data.repository
  if (!isRecord(repository)) {
    throw new TrackerError('fetch-failed', { id: 'error.repositoryNotVisible' })
  }

  const issue = repository.issue
  if (issue === null || issue === undefined) {
    throw new TrackerError('ticket-not-found', { id: 'error.ticket-not-found' })
  }
  if (!isRecord(issue)) throw invalidDetail(problem('notObject', named('detail')))
  return issue
}

function readIssueCore(issue: Record<string, unknown>): ParsedIssueCore {
  const number = readPositiveInteger(issue.number)

  return {
    number,
    title: readRequiredString(issue.title, named('title')),
    body: typeof issue.body === 'string' ? issue.body : '',
    state: readState(issue.state, number),
    labels: readLabels(issue.labels),
    author: readAuthor(issue.author, AUTHOR_FIELDS),
    assignees: readUserNodes(issue.assignees),
    url: readOptionalString(issue.url),
    createdAt: readRequiredString(issue.createdAt, named('createdAt')),
    updatedAt: readRequiredString(issue.updatedAt, named('updatedAt')),
  }
}

/** 分配人连接（`{ nodes: [...] }`）里的用户。 */
function readUserNodes(value: unknown): readonly TicketAuthor[] {
  if (!isRecord(value)) return []
  return readAuthors(value.nodes, AUTHOR_FIELDS)
}

function readCommentNodes(value: unknown): readonly TicketComment[] {
  if (!isRecord(value) || !Array.isArray(value.nodes)) return []

  const comments: TicketComment[] = []
  for (const node of value.nodes) {
    if (!isRecord(node)) continue
    const body = typeof node.body === 'string' ? node.body : ''
    if (body.length === 0) continue
    comments.push({
      author: readAuthor(node.author, AUTHOR_FIELDS),
      body,
      createdAt: readOptionalString(node.createdAt),
    })
  }
  return sortCommentsByTime(comments)
}

function readCommentPageInfo(value: unknown): {
  readonly hasNextPage: boolean
  readonly endCursor: string | null
} {
  if (!isRecord(value)) throw invalidDetail(missing(named('detail'), 'comments'))
  const pageInfo = value.pageInfo
  if (!isRecord(pageInfo)) throw invalidDetail(missing(named('comments'), 'pageInfo'))

  const hasNextPage = pageInfo.hasNextPage
  if (typeof hasNextPage !== 'boolean') {
    throw invalidDetail(problem('notBoolean', 'comments.pageInfo.hasNextPage'))
  }
  return { hasNextPage, endCursor: readOptionalString(pageInfo.endCursor) }
}

function readPositiveInteger(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw invalidDetail(problem('notPositive', named('number')))
  }
  return value
}
