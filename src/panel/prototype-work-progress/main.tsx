// PROTOTYPE, throwaway. Never merge. Question (#42): what should a ticket row show while work is
// running or waiting for review, and should the command button stay?
// Four variants, switchable with the bottom bar or ← →. Data is in memory only.
import * as React from 'react'
import { createRoot } from 'react-dom/client'

import { MESSAGES } from '../../protocol/i18n.ts'
import type { TicketSnapshot } from '../../protocol/tracker.ts'
import { COLORS, PANEL_SHEET, STATUS_BADGES } from '../task-panel-styles.ts'
import { TicketList } from '../ticket-list.tsx'
import { buildTicketRows } from '../ticket-tree.ts'
import { STATUS_LABEL_KEYS } from '../ticket-visuals.tsx'
import { createPanelClient } from '../transport.ts'
import { DEFAULT_ROW_FIELDS } from '../view-preference.ts'

// Show the panel in English, and teach the real row the two new badges.
Object.assign(MESSAGES['zh-CN'], MESSAGES.en, {
  'proto.inProgress': 'In progress',
  'proto.readyToClose': 'Ready to close',
})
const labels = STATUS_LABEL_KEYS as unknown as Record<string, string>
labels['in-progress'] = 'proto.inProgress'
labels['ready-to-close'] = 'proto.readyToClose'
const badges = STATUS_BADGES as unknown as Record<string, React.CSSProperties>
badges['in-progress'] = { ...badges['ready'], color: COLORS.accent }
badges['ready-to-close'] = { ...badges['ready'], color: 'var(--mwf-pr-merged)' }

type Progress = 'in-progress' | 'ready-to-close'
type Who = 'you' | 'agent' | 'queue' | 'stuck' | 'done'

interface Fixture {
  readonly ticket: TicketSnapshot
  readonly progress: Progress | null
  readonly who: Who
  /** The next thing that has to happen, in the Owner's words. */
  readonly todo: string
  /** Step on the pipeline: 0 ready, 1 working, 2 review, 3 closed. */
  readonly step: number
}

function fixture(
  number: number,
  title: string,
  rest: Partial<TicketSnapshot> & { pr?: { n: number } },
  progress: Progress | null,
  who: Who,
  step: number,
  todo: string,
): Fixture {
  const { pr, ...over } = rest
  const ticket = {
    ref: `#${number}`,
    number,
    title,
    state: 'open',
    category: 'enhancement',
    status: 'ready',
    labels: [],
    author: null,
    assignees: [],
    skillAction: 'implement',
    skillActionReason: 'ready-for-agent',
    createdAt: '2026-12-28T00:00:00Z',
    updatedAt: '2026-12-30T00:00:00Z',
    openBlockers: 0,
    ...(pr
      ? { linkedPullRequests: [{ number: pr.n, url: 'https://example.invalid', state: 'open' }] }
      : {}),
    ...over,
  } as TicketSnapshot
  return { ticket, progress, who, step, todo }
}

const triage = { status: 'open', skillAction: 'triage', category: null } as const

const FIXTURES: readonly Fixture[] = [
  fixture(101, '(ví dụ) PR đã xong, chờ mày review', { pr: { n: 201 } }, 'ready-to-close', 'you', 2, 'Review và merge PR #201'),
  fixture(102, '(ví dụ) Mày đã review và yêu cầu sửa', { pr: { n: 202 } }, 'ready-to-close', 'you', 2, 'Thật ra chờ agent sửa. Panel không đọc kết quả review'),
  fixture(41, 'Show one shared, centered loading icon', { pr: { n: 43 } }, 'in-progress', 'agent', 1, 'PR nháp #43 đang làm'),
  fixture(29, 'Show a centered loading icon while the UI is loading', { pr: { n: 43 } }, 'in-progress', 'agent', 1, 'PR nháp #43 đang làm'),
  fixture(106, '(ví dụ) Có worktree, chưa có PR', {}, 'in-progress', 'agent', 1, 'Đang làm trong worktree'),
  fixture(42, 'Ticket list does not show which tickets are in progress', {}, null, 'queue', 0, 'Giao cho agent'),
  fixture(104, '(ví dụ) Việc phải tự tay làm', { status: 'open', skillAction: 'none', skillActionReason: 'ready-for-human' }, null, 'you', 0, 'Mày tự làm'),
  fixture(105, '(ví dụ) Chờ người báo trả lời', { ...triage, skillActionReason: 'needs-info' }, null, 'you', 0, 'Trả lời câu hỏi còn thiếu'),
  fixture(31, 'Add the Matt plugin explainer as a docs tab', { ...triage, skillActionReason: 'needs-triage' }, null, 'you', 0, 'Phân loại ticket'),
  fixture(103, '(ví dụ) Bị ticket khác chặn', { status: 'blocked', openBlockers: 1, skillAction: 'none', skillActionReason: 'blocked' }, null, 'stuck', 0, 'Chờ ticket chặn xong'),
  fixture(107, '(ví dụ) Đã xong hẳn', { state: 'closed', status: 'closed', skillAction: 'none', skillActionReason: 'closed' }, null, 'done', 3, ''),
]

type ButtonRule = 'keep' | 'hide-done' | 'hide-both'

const hidesButton = (item: Fixture, rule: ButtonRule): boolean =>
  item.ticket.skillAction === 'implement' &&
  ((rule === 'hide-done' && item.progress === 'ready-to-close') ||
    (rule === 'hide-both' && item.progress !== null))

interface VariantProps {
  readonly rule: ButtonRule
  readonly reversed: boolean
  readonly say: (message: string) => void
}

const command = (ticket: TicketSnapshot): string =>
  ticket.skillAction === 'triage'
    ? `/supervise-feature ${ticket.ref} triage`
    : `/supervise-feature ${ticket.ref}`

/** The real ticket list for some fixtures, with the new badge values. */
function RealRows(props: VariantProps & { items: readonly Fixture[] }): React.ReactElement {
  const tickets = props.items.map(
    (item) => ({ ...item.ticket, status: item.progress ?? item.ticket.status }) as TicketSnapshot,
  )
  const hidden = props.items
    .filter((item) => hidesButton(item, props.rule))
    .map((item) => `[data-testid="skill-badge"][data-ref="${item.ticket.ref}"]{display:none!important}`)
    .join('')
  return (
    <>
      <style>{hidden}</style>
      <TicketList
        rows={buildTicketRows(tickets, 'flat', new Set())}
        layout="flat"
        emptyText=""
        copied={null}
        manualSkills={{
          load: () => new Promise(() => undefined),
          copy: async () => ({ outcome: 'copied', reason: null }),
        }}
        now={Date.parse('2026-12-31T00:00:00Z')}
        backend="github"
        workspaceRoot="/workspace"
        rowFields={{ ...DEFAULT_ROW_FIELDS, showAuthor: false, showCreatedAt: false }}
        client={createPanelClient(() => Promise.reject(new Error('prototype')))}
        onOpenEnvCheck={() => undefined}
        onPick={() => undefined}
        onSkillAction={(ticket) => props.say(`Sẽ copy: ${command(ticket)}`)}
        onToggleCollapse={() => undefined}
      />
    </>
  )
}

/** A: the spec. The real list, one new value in the status badge, sorted by status. */
function VariantA(props: VariantProps): React.ReactElement {
  const rank = (item: Fixture): number =>
    ['ready-to-close', 'in-progress', 'ready', 'blocked', 'open', 'closed'].indexOf(
      item.progress ?? item.ticket.status,
    )
  const sorted = [...FIXTURES].sort((a, b) => rank(a) - rank(b))
  if (props.reversed) sorted.reverse()
  return <RealRows {...props} items={sorted} />
}

function ActionButton(props: VariantProps & { item: Fixture }): React.ReactElement | null {
  const { ticket } = props.item
  if (ticket.skillAction === 'none' || hidesButton(props.item, props.rule)) return null
  return (
    <button className="act" type="button" onClick={() => props.say(`Sẽ copy: ${command(ticket)}`)}>
      {ticket.skillAction}
    </button>
  )
}

const GROUPS: readonly (readonly [Who, string])[] = [
  ['you', 'Chờ mày'],
  ['agent', 'Agent đang làm'],
  ['queue', 'Giao được'],
  ['stuck', 'Đang kẹt'],
  ['done', 'Đã đóng'],
]

/** D: B's groups around the real rows, with every button the panel has today. */
function VariantD(props: VariantProps): React.ReactElement {
  const ordered = props.reversed ? [...GROUPS].reverse() : GROUPS
  return (
    <div className="scroll stack">
      {ordered.map(([who, title]) => {
        const items = FIXTURES.filter((item) => item.who === who)
        return (
          <section key={who}>
            <h3 className={who === 'you' ? 'group you' : 'group'}>
              {title} <span>{items.length}</span>
            </h3>
            <RealRows {...props} items={items} />
          </section>
        )
      })}
    </div>
  )
}

/** B: grouped by who has to act. No status badge; the group is the status. */
function VariantB(props: VariantProps): React.ReactElement {
  const ordered = props.reversed ? [...GROUPS].reverse() : GROUPS
  return (
    <div className="scroll">
      {ordered.map(([who, title]) => {
        const items = FIXTURES.filter((item) => item.who === who)
        return (
          <section key={who}>
            <h3 className={who === 'you' ? 'group you' : 'group'}>
              {title} <span>{items.length}</span>
            </h3>
            {items.map((item) => (
              <div className="line" key={item.ticket.ref}>
                <div className="grow">
                  <div className="title">
                    <b>{item.ticket.ref}</b> {item.ticket.title}
                  </div>
                  {item.todo ? <div className="todo">{item.todo}</div> : null}
                </div>
                <ActionButton {...props} item={item} />
              </div>
            ))}
          </section>
        )
      })}
    </div>
  )
}

/** C: every row is a pipeline, plus who holds the ball. Order stays by number. */
function VariantC(props: VariantProps): React.ReactElement {
  const steps = ['Ready', 'Làm', 'Review', 'Đóng']
  const who: Record<Who, string> = {
    you: 'mày',
    agent: 'agent',
    queue: 'chưa ai',
    stuck: 'ticket khác',
    done: 'xong',
  }
  const items = [...FIXTURES].sort((a, b) => (a.ticket.number ?? 0) - (b.ticket.number ?? 0))
  if (props.reversed) items.reverse()
  return (
    <div className="scroll">
      {items.map((item) => (
        <div className="card" key={item.ticket.ref}>
          <div className="title">
            <b>{item.ticket.ref}</b> {item.ticket.title}
          </div>
          <div className="pipe">
            {steps.map((name, index) => (
              <span
                key={name}
                className={
                  index === item.step
                    ? item.who === 'stuck'
                      ? 'now stuck'
                      : 'now'
                    : index < item.step
                      ? 'past'
                      : ''
                }
              >
                {name}
              </span>
            ))}
          </div>
          <div className="foot">
            <span className={item.who === 'you' ? 'ball you' : 'ball'}>Chờ: {who[item.who]}</span>
            <span className="grow todo">{item.todo}</span>
            <ActionButton {...props} item={item} />
          </div>
        </div>
      ))}
    </div>
  )
}

const VARIANTS = [
  {
    key: 'A',
    name: 'Đổi badge (đúng spec)',
    Component: VariantA,
    gain: 'Giữ nguyên list đang dùng. Ít việc nhất.',
    loss: 'Phải đọc từng badge mới biết việc nào chờ mày.',
  },
  {
    key: 'B',
    name: 'Nhóm theo ai phải làm',
    Component: VariantB,
    gain: 'Mở ra là thấy việc của mày ở trên cùng.',
    loss: 'Phải viết lại spec #42 và cách sắp list.',
  },
  {
    key: 'C',
    name: 'Thanh tiến trình',
    Component: VariantC,
    gain: 'Thấy ticket đang ở bước nào và ai đang giữ.',
    loss: 'Mỗi dòng cao hơn, ít ticket trên một màn hình.',
  },
  {
    key: 'D',
    name: 'Nhóm B, dòng thật',
    Component: VariantD,
    gain: 'Nhóm như B, vẫn đủ nút PR, worktree, Manual skills.',
    loss: 'Dòng cao hơn B nên thấy ít ticket hơn.',
  },
] as const

const fromHash = (): number => {
  const key = /variant=([ABCD])/.exec(window.location.hash)?.[1]
  return Math.max(0, VARIANTS.findIndex((variant) => variant.key === key))
}

function App(): React.ReactElement {
  const [index, setIndex] = React.useState(fromHash)
  const [rule, setRule] = React.useState<ButtonRule>('hide-done')
  const [reversed, setReversed] = React.useState(false)
  const [message, say] = React.useState('')
  const variant = VARIANTS[index]!
  const move = React.useCallback((by: number) => {
    setIndex((current) => (current + by + VARIANTS.length) % VARIANTS.length)
  }, [])
  React.useEffect(() => {
    window.location.hash = `variant=${variant.key}`
  }, [variant.key])
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowLeft') move(-1)
      if (event.key === 'ArrowRight') move(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [move])
  const rules: readonly (readonly [ButtonRule, string])[] = [
    ['keep', 'Giữ nút ở mọi dòng'],
    ['hide-done', 'Ẩn ở Ready to close'],
    ['hide-both', 'Ẩn cả In progress'],
  ]
  return (
    <div className="page">
      <style>{PANEL_SHEET}</style>
      <aside>
        <h1>PROTOTYPE #42</h1>
        <p>Một dòng ticket nên hiện gì khi đang làm hoặc chờ review?</p>
        <h2>
          {variant.key}. {variant.name}
        </h2>
        <p>Được: {variant.gain}</p>
        <p>Mất: {variant.loss}</p>
        <h2>Nút implement</h2>
        {rules.map(([value, label]) => (
          <label key={value}>
            <input type="radio" checked={rule === value} onChange={() => setRule(value)} /> {label}
          </label>
        ))}
        <h2>Sort</h2>
        <label>
          <input type="checkbox" checked={reversed} onChange={() => setReversed(!reversed)} /> Đảo chiều
        </label>
        <p className="said">{message}</p>
      </aside>
      <main data-mattwf-panel="">
        <variant.Component rule={rule} reversed={reversed} say={say} />
      </main>
      <nav>
        <button type="button" onClick={() => move(-1)}>←</button>
        <span>
          {variant.key}. {variant.name}
        </span>
        <button type="button" onClick={() => move(1)}>→</button>
      </nav>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
