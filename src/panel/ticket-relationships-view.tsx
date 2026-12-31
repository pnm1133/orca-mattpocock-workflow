import * as React from 'react'
import type {
  RpcResult,
  TicketRelationships,
  WorkspaceSnapshot,
} from '../protocol/tracker.ts'
import type { DiagramFrame } from './detail-navigation.ts'
import { useMessages } from './i18n.ts'
import { LoadingState } from './loading-state.tsx'
import { BUTTON_STYLE } from './task-panel-styles.ts'
import { useEscapeKey } from './ticket-detail-hooks.ts'
import { projectRelationships } from './ticket-relationships.ts'
import { Diagram } from './ticket-relationships-diagram.tsx'
import { diagramLoadingStyle, diagramStyle } from './ticket-relationships-styles.ts'
import { coverageText } from './ticket-relationships-text.ts'
import type { PanelClient } from './transport.ts'

/** The caller must key the view by `workspaceRoot` and `start`: the kept diagram is not checked against them. */
interface Props {
  client: PanelClient
  workspaceRoot: string
  start: string
  snapshot: WorkspaceSnapshot
  /** Where to resume; read only when the view mounts. */
  frame: DiagramFrame
  /** A reply landed for `snapshot`: the caller replaces the diagram in its frame, or drops it without a `result`. */
  onRead: (snapshot: WorkspaceSnapshot, result?: TicketRelationships) => void
  onOpen: (ref: string, frame: DiagramFrame) => void
  onBack: () => void
  /** 返回会直接回到列表（图是从列表打开的）；按钮写「返回列表」。 */
  backToList?: boolean
  onList: () => void
}

/** A relationships reply together with the snapshot it was read for. */
interface Read {
  readonly snapshot: WorkspaceSnapshot
  readonly reply: RpcResult<TicketRelationships>
  /** Taken from a frame that must be read again; a reply that lands here never has it. */
  readonly reread?: boolean
}

/**
 * Reads the relationships of the starting ticket again for every GitHub snapshot.
 *
 * While a read is pending, the last successful reply is returned with the snapshot it belongs to,
 * so the diagram stays on screen. A failed reply counts only for its own snapshot, and nothing
 * older comes back after it. Undefined means there is nothing to draw yet.
 */
function useRemote(props: Props): Read | undefined {
  const { client, workspaceRoot, start, snapshot, onRead } = props
  // The frame of the mount: `onRead` changes the prop, and that must not start another read.
  const [frame] = React.useState(props.frame)
  const [response, setResponse] = React.useState<Read>()
  React.useEffect(() => {
    if (snapshot.backend !== 'github') return
    if (frame.snapshot === snapshot && frame.result && !frame.reread) return
    let active = true
    void client.getRelationships(workspaceRoot, start).then((reply) => {
      if (!active) return
      setResponse({ snapshot, reply })
      onRead(snapshot, reply.ok ? reply.result : undefined)
    })
    return () => {
      active = false
    }
  }, [client, workspaceRoot, start, snapshot, frame])
  const saved = React.useMemo<Read | undefined>(
    () =>
      frame.snapshot && frame.result
        ? {
            snapshot: frame.snapshot,
            reply: { ok: true, result: frame.result },
            ...(frame.reread && { reread: true }),
          }
        : undefined,
    [frame],
  )
  const last = response ?? saved
  if (snapshot.backend !== 'github' || !last) return undefined
  return last.snapshot === snapshot || last.reply.ok ? last : undefined
}

export function TicketRelationshipsView(props: Props) {
  const { snapshot, start, frame } = props
  const t = useMessages()
  useEscapeKey(props.onBack)
  const read = useRemote(props)
  const reply = read?.reply
  // The snapshot the diagram on screen was read for; older than `snapshot` while a re-read is pending.
  const basis = read?.snapshot ?? snapshot
  const local = snapshot.backend !== 'github'
  const remote = reply?.ok ? reply.result : undefined
  const graph = React.useMemo(
    () => (local || remote ? projectRelationships(basis, start, remote) : null),
    [basis, start, local, remote],
  )
  const gone = graph
    ? !graph.nodes.find((n) => n.ref === start)?.ticket
    : reply?.ok === false && reply.error.code === 'ticket-not-found'
  const root = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const focus = React.useRef(frame.focus)
  const revealed = React.useRef(false)
  const restore = React.useRef(frame.scroll)
  React.useLayoutEffect(() => {
    heading.current?.focus()
    focus.current = frame.focus
  }, [])
  React.useLayoutEffect(() => {
    if (!graph && !reply) return
    const container = root.current
    if (!container) return
    if (focus.current) {
      const button = Array.from(
        container.querySelectorAll<HTMLButtonElement>('button[data-ref]'),
      ).find((b) => b.dataset.ref === focus.current)
      const target = button ?? heading.current
      target?.focus({ preventScroll: true })
      if (restore.current === undefined) target?.scrollIntoView({ block: 'nearest' })
    }
    if (restore.current !== undefined) container.scrollTop = restore.current
    else if (graph && !revealed.current) {
      // First view: bring the starting card into sight and leave focus on the heading.
      revealed.current = true
      if (!focus.current)
        container
          .querySelector<HTMLElement>('[data-ref="' + CSS.escape(start) + '"]')
          ?.scrollIntoView?.({ block: 'center' })
    }
    restore.current = undefined
  }, [graph, reply])
  const loading = !graph && !reply
  const message = gone
    ? t('relationships.gone')
    : graph
      ? coverageText(t, graph, local)
      : reply
        ? t('relationships.failed')
        : t('relationships.loading')
  return (
    <div
      ref={root}
      style={loading ? diagramLoadingStyle : diagramStyle}
      data-testid="diagram"
      onFocus={(e) => {
        focus.current = e.target.dataset.ref
      }}
    >
      {/* One block, so the loading column does not stretch the back button. */}
      <div>
        <button
          type="button"
          style={{
            ...BUTTON_STYLE,
            whiteSpace: 'normal',
            maxWidth: '100%',
            overflowWrap: 'anywhere',
          }}
          data-testid="diagram-back"
          onClick={props.onBack}
        >
          {props.backToList ? t('detail.back') : t('detail.backTo', { ref: start })}
        </button>
        <h2 tabIndex={-1} ref={heading} data-testid="relationship-heading">
          {t('relationships.title')}
        </h2>
      </div>
      {/* The live region is always the same element: only its text and the icon change. */}
      <LoadingState active={loading}>
        <p
          role="status"
          aria-live="polite"
          data-testid="coverage"
          style={loading ? { margin: 0 } : undefined}
        >
          {message}
        </p>
      </LoadingState>
      {gone && (
        <button
          style={{
            ...BUTTON_STYLE,
            whiteSpace: 'normal',
            maxWidth: '100%',
            overflowWrap: 'anywhere',
          }}
          onClick={props.onList}
        >
          {t('detail.back')}
        </button>
      )}
      {graph && !gone && (
        <Diagram
          graph={graph}
          start={start}
          onOpen={(ref) =>
            props.onOpen(ref, {
              focus: ref,
              scroll: root.current?.scrollTop ?? 0,
              // Never the newer snapshot: a kept reply must not count as current on return.
              snapshot: basis,
              ...(remote && { result: remote }),
              // The pending re-read is dropped with this view, so the way back must start it again.
              ...(read?.reread && { reread: true }),
            })
          }
        />
      )}
    </div>
  )
}
