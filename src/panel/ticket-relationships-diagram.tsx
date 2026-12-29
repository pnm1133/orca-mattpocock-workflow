import * as React from 'react'
import { useMessages } from './i18n.ts'
import type { projectRelationships, RelationshipLine } from './ticket-relationships.ts'
import {
  assignLanes,
  GUTTER_RESERVE,
  gutterWidth,
  lanePitch,
  planConnectors,
} from './ticket-relationships-layout.ts'
import { cardStyle } from './ticket-relationships-styles.ts'

type Graph = ReturnType<typeof projectRelationships>

const GAP = 22
const STROKE = 1.5

export function Diagram({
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
  const [paths, setPaths] = React.useState<string[]>([])
  const plan = React.useMemo(
    () =>
      planConnectors(
        graph.edges,
        graph.nodes.map((n) => n.ref),
      ),
    [graph],
  )
  const gutter = gutterWidth(plan.gutterLanes)
  React.useLayoutEffect(() => {
    const box = layout.current!
    function measure() {
      const origin = box.getBoundingClientRect()
      const cards = new Map<string, { top: number; bottom: number; left: number }>()
      for (const card of box.querySelectorAll<HTMLElement>('[data-ref]')) {
        const r = card.getBoundingClientRect()
        cards.set(card.dataset.ref!, {
          top: r.top - origin.top,
          bottom: r.bottom - origin.top,
          left: r.left - origin.left,
        })
      }
      const anchors = new Map<string, number>()
      for (const row of box.querySelectorAll<HTMLElement>('[data-edges]')) {
        const r = row.getBoundingClientRect()
        const y = r.top + r.height / 2 - origin.top
        for (const edge of row.dataset.edges!.split(',')) anchors.set(row.dataset.side! + edge, y)
      }
      const next = new Array<string>(graph.edges.length).fill('')
      for (const { edge, slot } of plan.short) {
        const e = graph.edges[edge]!
        const from = cards.get(e.from)
        const to = cards.get(e.to)
        if (!from || !to) continue
        const x = to.left + 14 + slot * 8
        next[edge] =
          from.top < to.top
            ? `M ${x} ${from.bottom} V ${to.top}`
            : `M ${x} ${from.top} V ${to.bottom}`
      }
      const left = cards.values().next().value?.left ?? 0
      const ys = plan.long.map(
        (edge) => [anchors.get('from' + edge) ?? 0, anchors.get('to' + edge) ?? 0] as const,
      )
      const { lane, count } = assignLanes(ys)
      const pitch = lanePitch(count, left - GUTTER_RESERVE)
      plan.long.forEach((edge, k) => {
        const [from, to] = ys[k]!
        const x = left - 16 - pitch * lane[k]!
        next[edge] = `M ${left} ${from} H ${x} V ${to} H ${left - 1}`
      })
      setPaths(next)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    for (const child of box.children)
      if (child.tagName.toLowerCase() !== 'svg') observer.observe(child)
    return () => observer.disconnect()
  }, [graph, plan, t])
  function label({ kind, out }: RelationshipLine) {
    if (kind === 'parent') return out ? t('relationships.children') : t('relationships.parent')
    return out ? t('relationships.blocks') : t('relationships.blockedBy')
  }
  return (
    <div
      ref={layout}
      style={{
        position: 'relative',
        display: 'grid',
        gap: GAP,
        paddingLeft: gutter ? `min(46%, ${gutter}px)` : 0,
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
            d={paths[i] || undefined}
            stroke="currentColor"
            fill="none"
            strokeWidth={STROKE}
            strokeDasharray={e.kind === 'blocks' ? '4 3' : undefined}
            markerEnd={'url(#' + id + ')'}
          />
        ))}
      </svg>
      {graph.nodes.map(({ ref, ticket, lines }) => {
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
            {lines.map((line) => (
              <span
                key={line.kind + line.out}
                style={{ display: 'block', marginTop: 5 }}
                data-edges={line.edges.join(',')}
                data-side={line.out ? 'from' : 'to'}
              >
                <span aria-hidden="true">{line.out ? '→ ' : '← '}</span>
                {label(line)} {line.refs.join(', ')}
              </span>
            ))}
          </Tag>
        )
      })}
    </div>
  )
}
