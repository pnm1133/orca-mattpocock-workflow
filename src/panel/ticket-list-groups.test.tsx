// @vitest-environment happy-dom
/** The grouped TicketList shares focus return, highlight, hover and copy failure with the full rows. */
import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MESSAGES } from '../protocol/i18n.ts'
import type { TicketSnapshot } from '../protocol/tracker.ts'
import { groupTickets } from './action-group.ts'
import { act } from 'react'
import { click, mustFind, render, settle, setupDom, teardownDom } from './dom-test-support.ts'
import { makeTicket } from './ticket-detail-test-support.ts'
import { TicketList, type ListPosition } from './ticket-list.tsx'
import { buildTicketRows } from './ticket-tree.ts'

const ZH = MESSAGES['zh-CN']
const URL15 = 'https://github.com/acme/repo/issues/15'

const ticketsList = (): readonly TicketSnapshot[] => [
  makeTicket({ ref: '#15', number: 15, title: 'Fifteen', url: URL15 }),
  makeTicket({ ref: '#16', number: 16, title: 'Sixteen' }),
]

function list(
  extra: {
    readonly position?: React.MutableRefObject<ListPosition | null>
    readonly focused?: string
    readonly onPick?: (ticket: TicketSnapshot) => void
    readonly onRelationships?: (ticket: TicketSnapshot) => void
  } = {},
): React.ReactElement {
  const groups = groupTickets(ticketsList(), undefined, 'asc')
  return (
    <TicketList
      rows={buildTicketRows(groups.flatMap((group) => group.tickets), 'flat', new Set())}
      groups={groups}
      layout="flat"
      emptyText="empty"
      copied={null}
      now={Date.parse('2026-06-01T00:00:00Z')}
      workspaceRoot="/workspace"
      onPick={extra.onPick ?? (() => undefined)}
      onSkillAction={() => undefined}
      onToggleCollapse={() => undefined}
      {...(extra.position === undefined ? {} : { position: extra.position })}
      {...(extra.focused === undefined ? {} : { focused: extra.focused })}
      {...(extra.onRelationships === undefined ? {} : { onRelationships: extra.onRelationships })}
    />
  )
}

beforeEach(() => {
  setupDom()
})

afterEach(async () => {
  await teardownDom()
  Reflect.deleteProperty(navigator, 'clipboard')
  Reflect.deleteProperty(document, 'execCommand')
  vi.restoreAllMocks()
})

describe('grouped list shared behaviour', () => {
  it('labels each group with its name and count', async () => {
    await render(list())

    const section = mustFind('action-group')
    expect(section.getAttribute('aria-label')).toBe('可接，2 张')
    expect(mustFind('action-group-count').textContent).toBe('2')
  })

  it('highlights the ticket an overview jump points at', async () => {
    await render(list({ focused: '#16' }))

    const row = document.querySelector('[data-testid="ticket-row"][data-ref="#16"]')
    expect(row?.getAttribute('data-focused')).toBe('true')
    expect(document.querySelector('[data-testid="ticket-row"][data-ref="#15"]')?.getAttribute('data-focused')).toBeNull()
  })

  it('returns focus to the title it left from, and consumes the saved position', async () => {
    const position = { current: { workspace: '/workspace', ref: '#16', scroll: 40 } as ListPosition | null }
    await render(list({ position }))

    expect(document.activeElement?.getAttribute('data-ref')).toBe('#16')
    expect(mustFind('ticket-list').scrollTop).toBe(40)
    expect(position.current).toBeNull()
  })

  it('returns focus to the Relationships button when it opened the diagram', async () => {
    const position = {
      current: { workspace: '/workspace', ref: '#15', scroll: 0, focus: 'relationships' } as ListPosition | null,
    }
    await render(list({ position, onRelationships: () => undefined }))

    expect(document.activeElement?.getAttribute('data-testid')).toBe('ticket-relationships')
    expect(document.activeElement?.getAttribute('data-ref')).toBe('#15')
  })

  it('saves the position when the title opens the detail', async () => {
    const position = { current: null as ListPosition | null }
    const onPick = vi.fn()
    await render(list({ position, onPick }))

    await click(document.querySelector('[data-testid="ticket-row"][data-ref="#15"]') as HTMLElement)

    expect(onPick).toHaveBeenCalledTimes(1)
    expect(position.current?.ref).toBe('#15')
  })

  it('shows the copy failure box under the row when the clipboard fails', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => Promise.reject(new Error('denied')) },
    })
    Reflect.deleteProperty(document, 'execCommand')
    await render(list())

    await click(document.querySelector('[data-testid="ticket-ref"][data-ref="#15"]') as HTMLElement)
    await settle()
    await settle()

    expect(mustFind('ticket-copy-error').textContent).toContain(ZH['copy.clipboardUnavailable'])
    expect((mustFind('ticket-link') as HTMLInputElement).value).toBe(URL15)
  })

  it('opens the hover card after the dwell delay', async () => {
    vi.useFakeTimers()
    await render(list())

    const content = document.querySelector('[data-testid="ticket-row-content"]') as HTMLElement
    await act(async () => {
      content.dispatchEvent(new Event('pointerover', { bubbles: true }))
      vi.advanceTimersByTime(400)
    })

    expect(document.querySelector('[data-testid="ticket-hover-card"]')).not.toBeNull()
    vi.useRealTimers()
  })
})

describe('tree layout shared behaviour on compact rows', () => {
  const treeTickets = (): readonly TicketSnapshot[] => [
    makeTicket({ ref: '#15', number: 15, title: 'Parent fifteen', url: URL15 }),
    makeTicket({ ref: '#16', number: 16, title: 'Child sixteen', parent: '#15' }),
  ]

  function treeList(
    extra: {
      readonly position?: React.MutableRefObject<ListPosition | null>
      readonly focused?: string
      readonly onPick?: (ticket: TicketSnapshot) => void
      readonly onRelationships?: (ticket: TicketSnapshot) => void
    } = {},
  ): React.ReactElement {
    return (
      <TicketList
        rows={buildTicketRows(treeTickets(), 'hierarchy', new Set())}
        layout="hierarchy"
        emptyText="empty"
        copied={null}
        now={Date.parse('2026-06-01T00:00:00Z')}
        workspaceRoot="/workspace"
        onPick={extra.onPick ?? (() => undefined)}
        onSkillAction={() => undefined}
        onToggleCollapse={() => undefined}
        {...(extra.position === undefined ? {} : { position: extra.position })}
        {...(extra.focused === undefined ? {} : { focused: extra.focused })}
        {...(extra.onRelationships === undefined ? {} : { onRelationships: extra.onRelationships })}
      />
    )
  }

  it('restores focus and scroll when returning from detail or Relationships', async () => {
    const detailPosition = {
      current: { workspace: '/workspace', ref: '#16', scroll: 40 } as ListPosition | null,
    }
    await render(treeList({ position: detailPosition }))

    expect(document.querySelectorAll('[data-compact="true"]')).toHaveLength(2)
    expect(document.activeElement?.getAttribute('data-ref')).toBe('#16')
    expect(mustFind('ticket-list').scrollTop).toBe(40)

    await teardownDom()
    setupDom()
    const relPosition = {
      current: {
        workspace: '/workspace',
        ref: '#15',
        scroll: 25,
        focus: 'relationships',
      } as ListPosition | null,
    }
    await render(treeList({ position: relPosition, onRelationships: () => undefined }))

    expect(document.activeElement?.getAttribute('data-testid')).toBe('ticket-relationships')
    expect(document.activeElement?.getAttribute('data-ref')).toBe('#15')
    expect(mustFind('ticket-list').scrollTop).toBe(25)
  })

  it('copies the ticket URL without opening detail, and shows the copy failure box on failure', async () => {
    const onPick = vi.fn()
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    await render(treeList({ onPick }))

    expect(document.querySelectorAll('[data-compact="true"]')).toHaveLength(2)
    await click(document.querySelector('[data-testid="ticket-ref"][data-ref="#15"]') as HTMLElement)
    await settle()
    expect(writeText).toHaveBeenCalledWith(URL15)
    expect(onPick).not.toHaveBeenCalled()

    await teardownDom()
    setupDom()
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => Promise.reject(new Error('denied')) },
    })
    Reflect.deleteProperty(document, 'execCommand')
    await render(treeList({ onPick }))

    await click(document.querySelector('[data-testid="ticket-ref"][data-ref="#15"]') as HTMLElement)
    await settle()
    await settle()

    expect(mustFind('ticket-copy-error').textContent).toContain(ZH['copy.clipboardUnavailable'])
    expect((mustFind('ticket-link') as HTMLInputElement).value).toBe(URL15)
  })

  it('opens the hover card after the dwell delay in tree layout', async () => {
    vi.useFakeTimers()
    await render(treeList())

    expect(document.querySelectorAll('[data-compact="true"]')).toHaveLength(2)
    const content = document.querySelector('[data-testid="ticket-row-content"]') as HTMLElement
    await act(async () => {
      content.dispatchEvent(new Event('pointerover', { bubbles: true }))
      vi.advanceTimersByTime(400)
    })

    expect(document.querySelector('[data-testid="ticket-hover-card"]')).not.toBeNull()
    vi.useRealTimers()
  })
})
