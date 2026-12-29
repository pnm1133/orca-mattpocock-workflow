import * as React from 'react'
import type {
  RelationshipEdge,
  RpcResult,
  TicketRelationships,
  WorkspaceSnapshot,
} from '../protocol/tracker.ts'
import type { DiagramFrame } from './detail-navigation.ts'
import { useMessages } from './i18n.ts'
import { BUTTON_STYLE } from './task-panel-styles.ts'
import { useEscapeKey } from './ticket-detail-hooks.ts'
import { projectRelationships } from './ticket-relationships.ts'
import { cardStyle, diagramStyle } from './ticket-relationships-styles.ts'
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
    ? !graph.nodes[0]?.ticket
    : reply?.ok === false && reply.error.code === 'ticket-not-found'
  const root = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const focus = React.useRef(frame.focus)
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

type Graph = ReturnType<typeof projectRelationships>

function Diagram({
  graph,
  start,
  onOpen,
}: {
  graph: Graph
  start: string
  onOpen: (ref: string) => void
}) {
  const t = useMessages()
  const layout = React.useRef<HTMLDivElement>(null)
  const id = React.useId()
  const [paths, setPaths] = React.useState<{ d: string; width: number }[]>([])
  React.useLayoutEffect(() => {
    const box = layout.current!
    function measure() {
      const origin = box.getBoundingClientRect()
      const anchors = new Map<string, number>()
      for (const port of box.querySelectorAll<HTMLElement>('[data-port]')) {
        const rect = port.getBoundingClientRect()
        anchors.set(port.dataset.port!, rect.top + rect.height / 2 - origin.top)
      }
      const x = box.lastElementChild!.getBoundingClientRect().left - origin.left
      // Reserve 16px for turns and arrowheads and 2px at the outer edge.
      // Keep half of each lane clear even when the gutter caps its spacing.
      const pitch = Math.min(3, Math.max(0, x - 18) / Math.max(1, graph.edges.length - 1))
      setPaths(
        graph.edges.map((_, i) => {
          const lane = x - 16 - pitch * i
          const from = anchors.get('from' + i)
          const to = anchors.get('to' + i)
          return { d: `M ${x} ${from} H ${lane} V ${to} H ${x - 1}`, width: pitch / 2 }
        }),
      )
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    for (const child of box.children)
      if (child.tagName.toLowerCase() !== 'svg') observer.observe(child)
    return () => observer.disconnect()
  }, [graph, t])
  function label(edge: RelationshipEdge, out: boolean) {
    if (edge.kind === 'parent') return out ? t('relationships.children') : t('relationships.parent')
    return out ? t('relationships.blocks') : t('relationships.blockedBy')
  }
  return (
    <div
      ref={layout}
      style={{
        position: 'relative',
        display: 'grid',
        gap: 16,
        paddingLeft: graph.edges.length
          ? `min(46%, ${Math.max(32, 16 + graph.edges.length * 3)}px)`
          : 0,
        gridTemplateColumns: 'minmax(0,1fr)',
      }}
    >
      <svg
        aria-hidden="true"
        width="100%"
        height="100%"
        style={{ position: 'absolute', pointerEvents: 'none' }}
      >
        <defs>
          <marker
            id={id}
            viewBox="0 0 8 8"
            refX="8"
            refY="4"
            markerUnits="userSpaceOnUse"
            markerWidth="9"
            markerHeight="9"
            orient="auto"
          >
            <path d="M0 0 L8 4 L0 8 Z" fill="currentColor" />
          </marker>
        </defs>
        {graph.edges.map((e, i) => (
          <path
            key={i}
            d={paths[i]?.d}
            stroke="currentColor"
            fill="none"
            strokeWidth={paths[i]?.width}
            strokeDasharray={e.kind === 'blocks' ? '4 3' : undefined}
            markerEnd={'url(#' + id + ')'}
          />
        ))}
      </svg>
      {graph.nodes.map(({ ref, ticket, ports }) => {
        const Tag = ticket ? 'button' : 'div'
        return (
          <Tag
            key={ref}
            data-ref={ref}
            data-testid={'node-' + ref}
            style={{
              ...cardStyle,
              scrollMarginBlock: 6,
              ...(ticket && { cursor: 'pointer' }),
              ...(start === ref && { border: '2px solid var(--mwf-accent)' }),
            }}
            {...(ticket && { type: 'button' as const, onClick: () => onOpen(ref) })}
          >
            <strong>
              {ref} ·{' '}
              {ticket
                ? t(ticket.state === 'closed' ? 'status.closed' : 'status.open')
                : t('relationships.unavailable')}
            </strong>
            {ref === start && <strong> · {t('relationships.start')}</strong>}
            <span style={{ display: 'block' }}>{ticket?.title}</span>
            {ticket && 'openBlockers' in ticket && (
              <span style={{ display: 'block' }}>
                {t('relationships.count')} · {String(ticket.openBlockers)}
              </span>
            )}
            {ports.map(({ edge, index: i, side }) => (
              <span key={side + i} style={{ display: 'block', marginTop: 5 }} data-port={side + i}>
                <span aria-hidden="true">{side === 'from' ? '→ ' : '← '}</span>
                {label(edge, side === 'from')} {side === 'from' ? edge.to : edge.from}
              </span>
            ))}
          </Tag>
        )
      })}
    </div>
  )
}
