/**
 * 详情导航：当前打开的是哪张票、详情返回栈，以及从详情里按引用打开阻塞票。
 *
 * 返回栈保存详情目标与关联图的位置；关联图数据只在同一快照内算作最新，快照换了先显示旧图再重读。
 * 从列表打开详情时清空栈；从详情里打开阻塞项时压入当前目标。
 * 按引用打开、快照里没有这张票时也照常打开，只把快照行留空。
 */
import * as React from 'react'

import type { TicketRelationships, TicketSnapshot, WorkspaceSnapshot } from '../protocol/tracker.ts'
import type { DetailTarget } from './ticket-detail-view.tsx'
import { blockerNumber, findSnapshotTicket } from './ticket-ref.ts'

/** 从节点详情返回时恢复关联图的焦点、滚动位置与读到的结果；`snapshot` 是读 `result` 时的那份快照。 */
export interface DiagramFrame {
  readonly focus?: string
  readonly scroll?: number
  readonly snapshot?: WorkspaceSnapshot
  readonly result?: TicketRelationships
  /** `result` 是图还开着时落地的：再次进入时先显示它，但照常重读。 */
  readonly reread?: boolean
}

export interface DetailTargetState {
  readonly diagram?: DiagramFrame
  readonly restoreScroll?: number
  /** 详情所属工作区：工作区一变就立即失效，不会用新工作区去读旧票。 */
  readonly workspaceRoot: string
  readonly target: DetailTarget
}

export interface DetailNavigation {
  /** 当前工作区里打开的详情；没有或属于别的工作区时为 null。 */
  readonly open: DetailTargetState | null
  /** 返回栈顶的引用；栈空时为 null。 */
  readonly fromDiagram: boolean
  readonly backRef: string | null
  /** 从列表打开：清空返回栈。 */
  readonly openFromList: (ticket: TicketSnapshot) => void
  /** 从列表直接打开关联图：返回栈为空，返回即回列表。 */
  readonly openDiagramFromList: (ticket: TicketSnapshot) => void
  /** 从详情里打开一条阻塞项：压入当前目标，再按引用打开下一张。 */
  readonly showDiagram: (scroll: number) => void
  readonly openBlocker: (
    ref: string,
    snapshot: WorkspaceSnapshot | null,
    diagram?: DiagramFrame,
  ) => void
  /** 打开着的关联图读完了：成功则换掉帧里的旧图，失败（无 `result`）则清掉；打开帮助再回来时不会显示旧图。 */
  readonly keepDiagramRead: (snapshot: WorkspaceSnapshot, result?: TicketRelationships) => void
  /** 返回上一层；栈空时回列表。 */
  readonly back: () => void
  /** 清空详情与返回栈（页签栏回列表、切到概览）。 */
  readonly close: () => void
}

interface NavigationState {
  readonly open: DetailTargetState | null
  readonly stack: readonly DetailTargetState[]
}

const EMPTY: NavigationState = { open: null, stack: [] }

/**
 * 详情导航状态。
 * @param workspaceRoot - 当前工作区；undefined 时不能打开详情。
 * @returns 当前详情、返回栈顶与四个入口。
 */
export function useDetailNavigation(workspaceRoot: string | undefined): DetailNavigation {
  const [navigation, setNavigation] = React.useState<NavigationState>(EMPTY)

  // 换工作区时清空返回栈：不能把上一个仓库的票当成“上一张”。
  React.useEffect(() => {
    setNavigation((current) => {
      if (current.open?.workspaceRoot === workspaceRoot) return current
      if (
        current.open?.diagram ||
        current.open?.restoreScroll !== undefined ||
        current.stack.some((frame) => frame.diagram)
      )
        return EMPTY
      return { ...current, stack: [] }
    })
  }, [workspaceRoot])

  const open =
    navigation.open !== null && navigation.open.workspaceRoot === workspaceRoot
      ? navigation.open
      : null

  return {
    open,
    fromDiagram: navigation.stack.at(-1)?.diagram !== undefined,
    backRef: open === null ? null : (navigation.stack.at(-1)?.target.ref ?? null),
    openFromList: (ticket) => {
      if (workspaceRoot === undefined) return
      setNavigation({
        open: {
          workspaceRoot,
          target: { ref: ticket.ref, number: ticket.number, ticket },
        },
        stack: [],
      })
    },
    openDiagramFromList: (ticket) => {
      if (workspaceRoot === undefined) return
      setNavigation({
        open: {
          workspaceRoot,
          target: { ref: ticket.ref, number: ticket.number, ticket },
          diagram: {},
        },
        stack: [],
      })
    },
    showDiagram: (restoreScroll) => {
      setNavigation((current) => {
        const from = current.open
        if (!from || from.workspaceRoot !== workspaceRoot) return current
        return {
          open: { workspaceRoot: from.workspaceRoot, target: from.target, diagram: {} },
          stack: [...current.stack, { ...from, restoreScroll }],
        }
      })
    },
    openBlocker: (ref, snapshot, diagram) => {
      if (workspaceRoot === undefined) return
      setNavigation((current) => {
        const from = current.open
        if (from?.workspaceRoot !== workspaceRoot) return current
        const row = findSnapshotTicket(snapshot?.tickets, ref)
        return {
          open: {
            workspaceRoot,
            target: {
              ref,
              number: row?.number ?? blockerNumber(ref),
              ticket: row,
            },
          },
          stack: [...current.stack, diagram ? { ...from, diagram } : from],
        }
      })
    },
    keepDiagramRead: (snapshot, result) => {
      setNavigation((current) => {
        const { open } = current
        if (!open?.diagram) return current
        const { result: _outdated, ...place } = open.diagram
        const diagram = { ...place, snapshot, ...(result && { result, reread: true }) }
        return { ...current, open: { ...open, diagram } }
      })
    },
    back: () => {
      setNavigation((current) => {
        const previous = current.stack.at(-1)
        if (previous === undefined) return EMPTY
        return { open: previous, stack: current.stack.slice(0, -1) }
      })
    },
    close: () => {
      setNavigation(EMPTY)
    },
  }
}
