// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { button, click, find, render, setupDom, teardownDom } from './dom-test-support.ts'
import { ManualSkillsMenu, type ManualSkillsPort } from './manual-skills.tsx'

const PORT: ManualSkillsPort = {
  load: async (ref) => ({
    research: `/research ${ref}`,
    codebaseDesign: `/codebase-design ${ref}`,
    prototype: `/prototype ${ref}`,
    waitWhat: `/wait-what ${ref}`,
  }),
  copy: async () => ({ outcome: 'copied', reason: null }),
}

const expanded = (): string | null => button('manual-skills-trigger').getAttribute('aria-expanded')

beforeEach(setupDom)
afterEach(teardownDom)

describe('ManualSkillsMenu', () => {
  it('closes when the window loses focus, so a previous client gesture cannot be copied', async () => {
    await render(<ManualSkillsMenu refText="#18" port={PORT} />)
    await click(button('manual-skills-trigger'))
    expect(expanded()).toBe('true')

    await act(async () => {
      window.dispatchEvent(new Event('blur'))
    })

    expect(expanded()).toBe('false')
    expect(find('row-manual-skill-research')).toBeNull()
  })

  it('stays closed when the ticket reference changes and then changes back', async () => {
    await render(<ManualSkillsMenu refText="#18" port={PORT} />)
    await click(button('manual-skills-trigger'))

    await render(<ManualSkillsMenu refText="#19" port={PORT} />)
    expect(expanded()).toBe('false')
    await render(<ManualSkillsMenu refText="#18" port={PORT} />)

    expect(expanded()).toBe('false')
    expect(find('row-manual-skill-research')).toBeNull()
  })
})
