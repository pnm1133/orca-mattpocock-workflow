/**
 * 阻塞信息的合并规则。列表阶段先给出描述回退结果，补齐阶段拿到原生依赖后
 * 由这里合并；规则只实现一次，宿主不重复判定。
 */
import { countOpenBlockers } from './blocked-by.ts'
import type { BlockerResolution, Ticket, TicketState } from './ticket.ts'

/**
 * 把原生阻塞信息合并回后端返回的工单。
 *
 * 原生计数只有大于 0 时才覆盖列表阶段的值：原生关系为空时（如 GitLab 免费套餐的
 * links 接口返回空数组），不能把描述里已经算出的阻塞数冲掉。引用集合只在原生给出
 * 非空结果时覆盖，理由相同。已关闭票没有阻塞语义，保持原样。
 * @param tickets - 列表阶段的工单（`openBlockers` 可能来自描述回退）。
 * @param native - 原生补齐结果。
 * @returns 保持输入顺序的新数组。
 */
export function mergeNativeBlockers(
  tickets: readonly Ticket[],
  native: BlockerResolution,
): Ticket[] {
  return tickets.map((ticket) => {
    if (ticket.state !== 'open') return ticket

    const count = native.open.get(ticket.ref)
    const blockedBy = native.blockedBy.get(ticket.ref)
    if (
      (count === undefined || count <= 0) &&
      (blockedBy === undefined || blockedBy.length === 0)
    ) {
      return ticket
    }

    return {
      ...ticket,
      ...(count === undefined || count <= 0 ? {} : { openBlockers: count }),
      ...(blockedBy === undefined || blockedBy.length === 0 ? {} : { blockedBy }),
    }
  })
}

/** No native data: what a snapshot starts with before its first completion. */
export const NO_NATIVE_BLOCKERS: BlockerResolution = { open: new Map(), blockedBy: new Map() }

/**
 * Counts the open blockers of each open ticket with `blockedBy` again, from the states of the given
 * tickets. Needed after an incremental merge: closing a blocker does not change the ticket it blocks.
 * A blocker that is not loaded counts as open, as in the list phase.
 * @param tickets - Every loaded ticket, with the blockers from the ticket text.
 * @returns A new array in the same order; tickets without `blockedBy` are unchanged.
 */
export function recountBlockers(tickets: readonly Ticket[]): readonly Ticket[] {
  const states = new Map<string, TicketState>(tickets.map((ticket) => [ticket.ref, ticket.state]))
  return tickets.map((ticket) => {
    if (ticket.state !== 'open' || ticket.blockedBy === undefined || ticket.blockedBy.length === 0) {
      return ticket
    }
    return { ...ticket, openBlockers: countOpenBlockers(ticket.blockedBy, states) }
  })
}

/**
 * Finds the tickets whose native count may be wrong after a change: those with a changed blocker, and
 * those with an open blocker that no loaded ticket accounts for.
 * @param native - The native data of the previous snapshot.
 * @param changed - Refs of the tickets that changed.
 * @param loaded - Refs of every loaded ticket.
 * @returns Refs to read again.
 */
export function refsBlockedBy(
  native: BlockerResolution,
  changed: ReadonlySet<string>,
  loaded: ReadonlySet<string>,
): readonly string[] {
  const refs = new Set<string>()
  for (const [ref, blockers] of native.blockedBy) {
    if (blockers.some((blocker) => changed.has(blocker))) refs.add(ref)
  }
  for (const [ref, count] of native.open) {
    const blockers = native.blockedBy.get(ref)
    if (count > 0 && (blockers === undefined || blockers.some((blocker) => !loaded.has(blocker)))) {
      refs.add(ref)
    }
  }
  return [...refs]
}

/**
 * Replaces the native data of the tickets that were read again and keeps the rest. A ticket that was
 * read but is absent from the result has no native data any more.
 * @param previous - The native data so far.
 * @param read - Refs of the tickets that were read.
 * @param fresh - What the backend returned for them.
 * @returns The combined native data.
 */
export function replaceNativeBlockers(
  previous: BlockerResolution,
  read: ReadonlySet<string>,
  fresh: BlockerResolution,
): BlockerResolution {
  const combine = <T>(before: ReadonlyMap<string, T>, after: ReadonlyMap<string, T>) =>
    new Map([...[...before].filter(([ref]) => !read.has(ref)), ...after])
  return {
    open: combine(previous.open, fresh.open),
    blockedBy: combine(previous.blockedBy, fresh.blockedBy),
  }
}
