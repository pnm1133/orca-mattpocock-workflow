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
import { createPanelClient } from './transport.ts'
import { DEFAULT_ROW_FIELDS } from './view-preference.ts'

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
      manualSkills={{
        load: () => new Promise(() => undefined),
        copy: async () => ({ outcome: 'copied', reason: null }),
      }}
      now={Date.parse('2026-06-01T00:00:00Z')}
      rowFields={DEFAULT_ROW_FIELDS}
      backend="github"
      workspaceRoot="/workspace"
      client={createPanelClient(() => Promise.reject(new Error('no request')))}
      onOpenEnvCheck={() => undefined}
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
