// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { mustFind, render, setupDom, teardownDom } from './dom-test-support.ts'
import { LoadingState } from './loading-state.tsx'
import { PANEL_SHEET } from './task-panel-styles.ts'

beforeEach(setupDom)
afterEach(teardownDom)

describe('LoadingState', () => {
  it('shows the text with an icon that assistive technology ignores', async () => {
    await render(<LoadingState testId="wait">Loading tickets…</LoadingState>)

    const state = mustFind('wait')
    expect(state.textContent).toBe('Loading tickets…')
    const icons = state.querySelectorAll('svg')
    expect(icons).toHaveLength(1)
    expect(icons[0]?.getAttribute('aria-hidden')).toBe('true')
  })

  it('announces nothing by itself', async () => {
    await render(<LoadingState testId="wait">Loading tickets…</LoadingState>)

    const state = mustFind('wait')
    expect(state.closest('[role], [aria-live]')).toBeNull()
    expect(state.querySelector('[role], [aria-live]')).toBeNull()
  })

  it("drops the icon when loading ends and keeps the caller's status element mounted", async () => {
    const view = (active: boolean, text: string) => (
      <LoadingState testId="wait" active={active}>
        <p role="status" data-testid="message">
          {text}
        </p>
      </LoadingState>
    )
    await render(view(true, 'Loading'))
    const message = mustFind('message')
    expect(mustFind('wait').querySelector('svg')).not.toBeNull()

    await render(view(false, 'Done'))
    expect(mustFind('wait').querySelector('svg')).toBeNull()
    expect(mustFind('message')).toBe(message)
    expect(message.textContent).toBe('Done')

    await render(view(true, 'Loading'))
    expect(mustFind('message')).toBe(message)
  })
})

describe('the loading icon rotation in the panel style sheet', () => {
  /** The declarations that apply to the icon, split by whether motion is reduced. */
  const rules = (sheet: string): string[] =>
    [...sheet.matchAll(/([^{}]*\[data-spin\][^{}]*)\{([^{}]*)\}/g)].map((match) => match[2] ?? '')
  const start = PANEL_SHEET.indexOf('@media (prefers-reduced-motion: reduce)')

  it('rotates the icon', () => {
    expect(rules(PANEL_SHEET.slice(0, start)).join()).toMatch(/animation:[^;]*infinite/)
  })

  it('stops the rotation when the system asks for reduced motion', () => {
    expect(start).toBeGreaterThan(-1)
    expect(rules(PANEL_SHEET.slice(start)).join()).toMatch(/animation:\s*none/)
  })

  it('marks the icon itself, without an inline animation that would beat the media query', async () => {
    await render(<LoadingState testId="wait">Loading</LoadingState>)

    const icon = mustFind('wait').querySelector('svg')
    expect(icon?.hasAttribute('data-spin')).toBe(true)
    expect(icon?.style.animation ?? '').toBe('')
  })
})
