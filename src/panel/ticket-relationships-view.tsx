import * as React from 'react'
import type {
  RpcResult,
  TicketRelationships,
  WorkspaceSnapshot,
} from '../protocol/tracker.ts'
import type { DiagramFrame } from './detail-navigation.ts'
import { useMessages } from './i18n.ts'
import { BUTTON_STYLE } from './task-panel-styles.ts'
import { useEscapeKey } from './ticket-detail-hooks.ts'
import { projectRelationships } from './ticket-relationships.ts'
import { Diagram } from './ticket-relationships-diagram.tsx'
import { diagramStyle } from './ticket-relationships-styles.ts'
import { coverageText } from './ticket-relationships-text.ts'
import type { PanelClient } from './transport.ts'

interface Props {
  client: PanelClient
  workspaceRoot: string
  start: string
  snapshot: WorkspaceSnapshot
  frame: DiagramFrame
  onOpen: (ref: string, frame: DiagramFrame) => void
  onBack: () => void
  /** 返回会直接回到列表（图是从列表打开的）；按钮写「返回列表」。 */
  backToList?: boolean
  onList: () => void
}

function useRemote({ client, workspaceRoot, start, snapshot, frame }: Props) {
  const [response, setResponse] = React.useState<{
    snapshot: WorkspaceSnapshot
    reply: RpcResult<TicketRelationships>
  }>()
  React.useEffect(() => {
    if (snapshot.backend !== 'github' || (frame.snapshot === snapshot && frame.result)) return
    let active = true
    void client.getRelationships(workspaceRoot, start).then((reply) => {
      if (active) setResponse({ snapshot, reply })
    })
    return () => {
      active = false
    }
  }, [client, workspaceRoot, start, snapshot, frame])
  const saved = React.useMemo(
    () => frame.result && { ok: true as const, result: frame.result },
    [frame],
  )
  if (frame.snapshot === snapshot && saved) return saved
  return response?.snapshot === snapshot ? response.reply : undefined
}

export function TicketRelationshipsView(props: Props) {
  const { snapshot, start, frame } = props
  const t = useMessages()
  useEscapeKey(props.onBack)
  const reply = useRemote(props)
  const local = snapshot.backend !== 'github'
  const remote = reply?.ok ? reply.result : undefined
  const graph = React.useMemo(
    () => (local || remote ? projectRelationships(snapshot, start, remote) : null),
    [snapshot, start, local, remote],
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
      style={diagramStyle}
      data-testid="diagram"
      onFocus={(e) => {
        focus.current = e.target.dataset.ref
      }}
    >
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
      <p role="status" aria-live="polite" data-testid="coverage">
        {message}
      </p>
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
              snapshot,
              ...(remote && { result: remote }),
            })
          }
        />
      )}
    </div>
  )
}
