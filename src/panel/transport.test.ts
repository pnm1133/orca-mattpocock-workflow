import { describe, expect, it } from 'vitest'

import { emptyMetrics } from '../protocol/snapshot-test-support.ts'
import type { TicketSnapshot, WorkspaceSnapshot } from '../protocol/tracker.ts'
import { createPanelClient, installSkills, removeSkill, updateSkill } from './transport.ts'

function ticket(overrides: Partial<TicketSnapshot> = {}): TicketSnapshot {
  return {
    ref: '#1',
    number: 1,
    title: '一张票',
    state: 'open',
    category: null,
    status: 'open',
    labels: [],
    author: null,
    assignees: [],
    skillAction: 'none',
    skillActionReason: 'untriaged',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-02T00:00:00Z',
    openBlockers: 0,
    ...overrides,
  }
}

function snapshot(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return {
    backend: 'github',
    repository: 'o/r',
    repositoryHost: 'github.com',
    fetchedAt: 1,
    viewer: 'cnzgray',
    loaded: 1,
    total: 1,
    hasMore: false,
    hierarchy: 'native',
    tickets: [ticket()],
    metrics: emptyMetrics(),
    blockersFinalized: true,
    source: 'live',
    stale: false,
    refreshError: null,
    revision: null,
    storeRevision: 0,
    ...overrides,
  }
}

function clientFor(result: unknown) {
  return createPanelClient(() => Promise.resolve({ ok: true, result }))
}

describe('快照响应校验', () => {
  it('接受带当前用户与分配人的快照', async () => {
    const response = await clientFor(snapshot()).get('/ws')

    expect(response.ok).toBe(true)
  })

  it('缺少 viewer 时按 fetch-failed 处理', async () => {
    const value = snapshot()
    const withoutViewer = { ...value } as Record<string, unknown>
    delete withoutViewer.viewer

    const response = await clientFor(withoutViewer).get('/ws')

    expect(response).toMatchObject({ ok: false, error: { code: 'fetch-failed' } })
  })

  it('viewer 不是字符串或 null 时拒绝', async () => {
    const response = await clientFor(snapshot({ viewer: 42 as unknown as string })).get('/ws')

    expect(response).toMatchObject({ ok: false, error: { code: 'fetch-failed' } })
  })

  it('某张票缺少 assignees 时拒绝', async () => {
    const value = snapshot()
    const withoutAssignees = { ...value.tickets[0] } as Record<string, unknown>
    delete withoutAssignees.assignees

    const response = await clientFor(snapshot({ tickets: [withoutAssignees as never] })).get(
      '/ws',
    )

    expect(response).toMatchObject({ ok: false, error: { code: 'fetch-failed' } })
  })

  it('assignees 仍是旧登录名字符串时拒绝', async () => {
    const response = await clientFor(
      snapshot({ tickets: [ticket({ assignees: ['alice' as never] })] }),
    ).get('/ws')

    expect(response).toMatchObject({ ok: false, error: { code: 'fetch-failed' } })
  })

  it('接受带工单链接的快照，也接受没有链接的旧快照', async () => {
    const url = 'https://github.com/o/r/issues/1'

    const linked = await clientFor(snapshot({ tickets: [ticket({ url })] })).get('/ws')
    const legacy = await clientFor(snapshot()).get('/ws')

    expect(linked.ok).toBe(true)
    expect(legacy.ok).toBe(true)
  })

  it('工单链接不是非空字符串时拒绝', async () => {
    const response = await clientFor(
      snapshot({ tickets: [ticket({ url: '' })] }),
    ).get('/ws')

    expect(response).toMatchObject({ ok: false, error: { code: 'fetch-failed' } })
  })
})

it('requests a scoped diagram and rejects malformed edges', async () => {
  const graph = {
    startRef: '#1',
    nodes: [ticket()],
    edges: [] as unknown[],
    unresolvedRefs: [],
    coverage: { status: 'complete', reasons: [] },
  }
  const client = createPanelClient(async (method, params) => {
    expect([method, params]).toEqual(['ticket.relationships', { workspaceRoot: '/ws', ref: '#1' }])
    return { ok: true, result: graph }
  })
  expect(await client.getRelationships('/ws', '#1')).toEqual({ ok: true, result: graph })
  graph.edges.push({ kind: 'mention', from: '#1', to: '#2' })
  expect((await client.getRelationships('/ws', '#1')).ok).toBe(false)
})

describe('work progress map validation', () => {
  const map = { '#1': 'in-progress', '#2': 'ready-to-close', '#3': 'odd' }
  const changed = [ticket()]
  const meta = () => {
    const { tickets: _tickets, ...rest } = snapshot()
    return rest
  }

  it('accepts a map or no map on a snapshot', async () => {
    expect((await clientFor(snapshot({ workProgress: map as never })).get('/ws')).ok).toBe(true)
    expect((await clientFor(snapshot()).get('/ws')).ok).toBe(true)
  })

  it('rejects a map that is not a plain object', async () => {
    for (const bad of [null, [], 'x', 3]) {
      const response = await clientFor(snapshot({ workProgress: bad as never })).get('/ws')
      expect(response).toMatchObject({ ok: false, error: { code: 'fetch-failed' } })
    }
  })

  it('accepts the map on delta and not-modified results, and without it', async () => {
    const refresh = (result: unknown) => clientFor(result).refresh('/ws', {})
    const delta = { kind: 'delta', ...meta(), changed, removed: [] }
    const notModified = { kind: 'not-modified', revision: null, storeRevision: 1, fetchedAt: 2 }

    expect((await refresh(delta)).ok).toBe(true)
    expect((await refresh({ ...delta, workProgress: map })).ok).toBe(true)
    expect((await refresh(notModified)).ok).toBe(true)
    expect((await refresh({ ...notModified, workProgress: map })).ok).toBe(true)
    expect((await refresh({ ...delta, workProgress: [] })).ok).toBe(false)
    expect((await refresh({ ...notModified, workProgress: null })).ok).toBe(false)
  })
})

describe('skill command resolution validation', () => {
  it('accepts a resolution without extra fields and with optional arrays', async () => {
    const plain = { style: 'claude', source: 'default' }
    const withArrays = {
      style: 'codex',
      source: 'remembered',
      missingIntakeSkills: ['matt-feature'],
      plugins: ['mattpocock-skills'],
    }

    expect(await clientFor(plain).skillCommand('/ws')).toEqual({ ok: true, result: plain })
    expect(await clientFor(withArrays).skillCommand('/ws')).toEqual({ ok: true, result: withArrays })
  })

  it('ignores unknown fields sent by an older worker', async () => {
    const withUnknownBooleans = {
      style: 'claude',
      source: 'default',
      legacyFlag: true,
      extraBoolean: true,
    }
    const withUnknownValues = {
      style: 'claude',
      source: 'default',
      unknownText: 'legacy',
      extraField: 123,
    }

    expect((await clientFor(withUnknownBooleans).skillCommand('/ws')).ok).toBe(true)
    expect((await clientFor(withUnknownValues).skillCommand('/ws')).ok).toBe(true)
  })

  it('rejects invalid style, source, or optional arrays', async () => {
    expect((await clientFor({ style: 'unknown', source: 'default' }).skillCommand('/ws')).ok).toBe(
      false,
    )
    expect((await clientFor({ style: 'claude', source: 'other' }).skillCommand('/ws')).ok).toBe(
      false,
    )
    expect(
      (
        await clientFor({
          style: 'claude',
          source: 'default',
          missingIntakeSkills: [123],
        }).skillCommand('/ws')
      ).ok,
    ).toBe(false)
    expect(
      (
        await clientFor({
          style: 'codex',
          source: 'default',
          plugins: 'mattpocock-skills',
        }).skillCommand('/ws')
      ).ok,
    ).toBe(false)
  })
})

describe('installed skill state validation', () => {
  const baseReport = () => ({
    checkedAt: 1,
    backend: 'github',
    repository: 'o/r',
    items: [],
    capabilities: [],
  })

  it('accepts env.check reports with valid installedSkills states and rejects invalid ones', async () => {
    const installedSkills = [
      { skill: 'matt-bug', directory: '/h/.claude/skills', folder: '/h/.claude/skills/matt-bug', state: 'missing' },
      { skill: 'matt-feature', directory: '/h/.claude/skills', folder: '/h/.claude/skills/matt-feature', state: 'current' },
      { skill: 'matt-bug', directory: '/h/.codex/skills', folder: '/h/.codex/skills/matt-bug', state: 'different', digest: 'abc123' },
      { skill: 'matt-feature', directory: '/h/.codex/skills', folder: '/h/.codex/skills/matt-feature', state: 'managed' },
    ]
    expect((await clientFor({ ...baseReport(), installedSkills }).envCheck('/ws')).ok).toBe(true)
    expect((await clientFor(baseReport()).envCheck('/ws')).ok).toBe(false)
    expect(
      (
        await clientFor({
          ...baseReport(),
          installedSkills: [{ ...installedSkills[2], digest: '' }],
        }).envCheck('/ws')
      ).ok,
    ).toBe(false)
    expect(
      (
        await clientFor({
          ...baseReport(),
          installedSkills: [{ ...installedSkills[0], state: 'unknown' }],
        }).envCheck('/ws')
      ).ok,
    ).toBe(false)
    expect(
      (
        await clientFor({
          ...baseReport(),
          installedSkills: [{ skill: 'matt-bug', directory: '/h', state: 'missing' }],
        }).envCheck('/ws')
      ).ok,
    ).toBe(false)
  })

  it('accepts skills.install results with per-file failures, managed list and states, and rejects invalid states', async () => {
    const valid = {
      targets: ['/h/.claude/skills'],
      installed: [],
      kept: [],
      managed: [{ skill: 'matt-feature', directory: '/h/.claude/skills' }],
      failed: [
        {
          skill: 'matt-bug',
          directory: '/h/.claude/skills',
          file: '/h/.claude/skills/matt-bug/agents/openai.yaml',
          reason: 'EACCES: permission denied',
        },
      ],
      states: [
        {
          skill: 'matt-bug',
          directory: '/h/.claude/skills',
          folder: '/h/.claude/skills/matt-bug',
          state: 'missing',
        },
      ],
    }
    expect((await installSkills(async () => ({ ok: true, result: valid }))).ok).toBe(true)
    const { managed: _m, ...withoutManaged } = valid
    expect((await installSkills(async () => ({ ok: true, result: withoutManaged }))).ok).toBe(false)
    const { states: _s, ...withoutStates } = valid
    expect((await installSkills(async () => ({ ok: true, result: withoutStates }))).ok).toBe(false)
    expect(
      (
        await installSkills(async () => ({
          ok: true,
          result: { ...valid, states: [{ skill: 'matt-bug', directory: '/h', folder: '/h/matt-bug', state: 'bad' }] },
        }))
      ).ok,
    ).toBe(false)
  })

  it('sends skills.update with target and digest and validates the update response', async () => {
    const params = { skill: 'matt-bug', directory: '/h/.claude/skills', digest: 'sha256-digest' }
    const valid = {
      skill: 'matt-bug',
      directory: '/h/.claude/skills',
      status: 'updated',
      failed: [],
      states: [
        {
          skill: 'matt-bug',
          directory: '/h/.claude/skills',
          folder: '/h/.claude/skills/matt-bug',
          state: 'current',
        },
      ],
    }

    const okResult = await updateSkill(params, async (method, input) => {
      expect([method, input]).toEqual(['skills.update', params])
      return { ok: true, result: valid }
    })
    expect(okResult).toEqual({ ok: true, result: valid })

    for (const status of ['changed', 'not-different', 'failed'] as const) {
      expect(
        (await updateSkill(params, async () => ({ ok: true, result: { ...valid, status } }))).ok,
      ).toBe(true)
    }

    expect(
      (await updateSkill(params, async () => ({ ok: true, result: { ...valid, status: 'bogus' } })))
        .ok,
    ).toBe(false)
    expect(
      (
        await updateSkill(params, async () => ({
          ok: true,
          result: { ...valid, failed: [{ bad: true }] },
        }))
      ).ok,
    ).toBe(false)
  })

  it('sends skills.remove with target, state and digest and validates the remove response', async () => {
    const params = {
      skill: 'matt-bug',
      directory: '/h/.claude/skills',
      state: 'different' as const,
      digest: 'sha256-digest',
    }
    const valid = {
      skill: 'matt-bug',
      directory: '/h/.claude/skills',
      status: 'removed',
      failed: [],
      states: [
        {
          skill: 'matt-bug',
          directory: '/h/.claude/skills',
          folder: '/h/.claude/skills/matt-bug',
          state: 'missing',
        },
      ],
    }

    const okResult = await removeSkill(params, async (method, input) => {
      expect([method, input]).toEqual(['skills.remove', params])
      return { ok: true, result: valid }
    })
    expect(okResult).toEqual({ ok: true, result: valid })

    for (const status of ['changed', 'not-removable', 'failed'] as const) {
      expect(
        (await removeSkill(params, async () => ({ ok: true, result: { ...valid, status } }))).ok,
      ).toBe(true)
    }

    expect(
      (await removeSkill(params, async () => ({ ok: true, result: { ...valid, status: 'bogus' } })))
        .ok,
    ).toBe(false)
  })
})
