import { mkdtempSync, readFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { OctotekSettingsSync, type SettingsSyncDeps } from './settings-sync-service'

type Doc = { revision: number; values: Record<string, unknown>; updatedAt: Record<string, number> }

// Postgres jsonb keeps object keys sorted by length, then bytes, not in the order they were sent.
function jsonbOrder(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(jsonbOrder)
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).sort(([a], [b]) =>
      a.length === b.length ? (a < b ? -1 : 1) : a.length - b.length
    )
    return Object.fromEntries(entries.map(([key, entry]) => [key, jsonbOrder(entry)]))
  }
  return value
}

function fakeServer(initial: Doc = { revision: 0, values: {}, updatedAt: {} }) {
  let doc = initial
  const calls: string[] = []
  const fetch = vi.fn(async (_url: string, init: RequestInit) => {
    calls.push(init.method ?? 'GET')
    if (init.method === 'PUT') {
      const body = JSON.parse(String(init.body)) as Doc & { baseRevision: number }
      if (body.baseRevision !== doc.revision) {
        return new Response(JSON.stringify({ error: 'revision_conflict', current: doc }), {
          status: 409
        })
      }
      doc = {
        revision: doc.revision + 1,
        values: jsonbOrder(body.values) as Doc['values'],
        updatedAt: body.updatedAt
      }
    }
    return new Response(JSON.stringify(doc), { status: 200 })
  })
  return {
    fetch,
    calls,
    get doc() {
      return doc
    },
    set doc(next: Doc) {
      doc = next
    }
  }
}

function computer(
  server: ReturnType<typeof fakeServer>,
  settings: Record<string, unknown>,
  clock = { t: 1000 }
) {
  const listeners = new Set<(u: Record<string, unknown>) => void>()
  const statePath = join(mkdtempSync(join(tmpdir(), 'octotek-sync-')), 'state.json')
  const set = (updates: Record<string, unknown>) => {
    Object.assign(settings, updates)
    for (const listener of listeners) {
      listener(updates)
    }
  }
  const deps: SettingsSyncDeps = {
    statePath,
    fetch: server.fetch,
    getSettings: () => settings,
    applySettings: async (updates) => set(updates),
    onSettingsChanged: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getAccount: async () => ({
      userId: 'user-1',
      endpoint: 'https://login.test/v1/octotek/settings',
      withAccessToken: async (op) => ({ value: await op('token') })
    }),
    now: () => clock.t
  }
  const sync = new OctotekSettingsSync(deps)
  return { sync, settings, set, statePath, deps }
}

describe('OctotekSettingsSync', () => {
  it('carries the look from one computer to another', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const mac = computer(
      server,
      { theme: 'dark', terminalFontSize: 16, workspaceDir: '/Users/me' },
      clock
    )
    expect(await mac.sync.sync()).toBe('updated')
    expect(server.doc.values).toEqual({ theme: 'dark', terminalFontSize: 16 })

    const laptop = computer(
      server,
      { theme: 'system', terminalFontSize: 12, workspaceDir: '/home/me' },
      clock
    )
    expect(await laptop.sync.sync()).toBe('updated')
    expect(laptop.settings).toEqual({
      theme: 'dark',
      terminalFontSize: 16,
      workspaceDir: '/home/me'
    })
    expect(await laptop.sync.sync()).toBe('in-sync')
  })

  it('uploads a local change and lets the other computer pick it up', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const a = computer(server, { theme: 'dark' }, clock)
    const b = computer(server, { theme: 'light' }, clock)
    await a.sync.sync()
    await b.sync.sync()
    expect(b.settings.theme).toBe('dark')

    a.sync.start()
    await a.sync.sync()
    clock.t = 5000
    a.set({ theme: 'light' })
    await a.sync.sync()
    expect(server.doc.values.theme).toBe('light')
    expect(server.doc.updatedAt.theme).toBe(5000)

    await b.sync.sync()
    expect(b.settings.theme).toBe('light')
    a.sync.stop()
  })

  it('never counts a rewrite of the value the account already has as an edit', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const mac = computer(server, { theme: 'dark' }, clock)
    await mac.sync.sync()
    const fresh = computer(server, { theme: 'system' }, clock)
    fresh.sync.start()
    await fresh.sync.sync()
    expect(fresh.settings.theme).toBe('dark')

    // A restart rewrites the setting it already holds; then the Mac changes it for real.
    clock.t = 5000
    fresh.set({ theme: 'dark' })
    clock.t = 6000
    mac.set({ theme: 'light' })
    mac.sync.start()
    mac.set({ theme: 'light' })
    await mac.sync.sync()
    await fresh.sync.sync()
    expect(server.doc.values.theme).toBe('light')
    expect(fresh.settings.theme).toBe('light')
    fresh.sync.stop()
    mac.sync.stop()
  })

  it('merges and retries when another computer saved first', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const a = computer(server, { theme: 'dark', terminalFontSize: 12 }, clock)
    await a.sync.sync()
    a.sync.start()
    await a.sync.sync()
    clock.t = 2000
    a.set({ terminalFontSize: 20 })
    // Another computer changed the theme meanwhile.
    server.doc = {
      revision: server.doc.revision + 1,
      values: { ...server.doc.values, theme: 'light' },
      updatedAt: { ...server.doc.updatedAt, theme: 1500 }
    }
    await a.sync.sync()
    expect(server.doc.values).toEqual({ theme: 'light', terminalFontSize: 20 })
    expect(a.settings).toEqual({ theme: 'light', terminalFontSize: 20 })
    a.sync.stop()
  })

  it('does nothing when turned off or signed out', async () => {
    const server = fakeServer()
    const off = computer(server, { theme: 'dark' })
    off.sync.setEnabled(false)
    expect(await off.sync.sync()).toBe('disabled')
    expect(JSON.parse(readFileSync(off.statePath, 'utf8')).enabled).toBe(false)

    const out = computer(server, { theme: 'dark' })
    out.deps.getAccount = async () => null
    expect(await new OctotekSettingsSync(out.deps).sync()).toBe('signed-out')
    expect(server.calls).toEqual([])
  })

  it('reports a needed sign-in without touching settings', async () => {
    const server = fakeServer({ revision: 1, values: { theme: 'light' }, updatedAt: { theme: 1 } })
    const pc = computer(server, { theme: 'dark' })
    pc.deps.getAccount = async () => ({
      userId: 'user-1',
      endpoint: 'https://login.test/v1/octotek/settings',
      withAccessToken: async () => null
    })
    expect(await new OctotekSettingsSync(pc.deps).sync()).toBe('reconnect-required')
    expect(pc.settings.theme).toBe('dark')
  })

  it('settles when the account copy comes back with object keys reordered', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const look = () => ({
      notifications: { enabled: true, agentTaskComplete: false },
      terminalPluginPalettes: [
        {
          id: 'plugin:a.b/c',
          colors: { foreground: '#ffffff', background: '#000000', red: '#f00' }
        }
      ]
    })
    const mac = computer(server, look(), clock)
    const pc = computer(server, look(), clock)
    await mac.sync.sync()
    await pc.sync.sync()
    server.calls.length = 0
    expect(await mac.sync.sync()).toBe('in-sync')
    expect(await pc.sync.sync()).toBe('in-sync')
    expect(server.calls).toEqual(['GET', 'GET'])
  })

  it('never retries a change this computer cannot hold in a loop', async () => {
    const server = fakeServer({
      revision: 1,
      values: { terminalMinimumContrastRatio: 4.5 },
      updatedAt: { terminalMinimumContrastRatio: 500 }
    })
    const clock = { t: 1000 }
    // This computer cleared the setting after the account's copy, and drops what it is given.
    const pc = computer(server, {}, clock)
    pc.deps.applySettings = async () => undefined
    await writeFile(
      pc.statePath,
      JSON.stringify({
        enabled: true,
        userId: 'user-1',
        revision: 1,
        stamps: { terminalMinimumContrastRatio: 900 },
        synced: {}
      })
    )
    const sync = new OctotekSettingsSync(pc.deps)
    await sync.sync()
    expect(server.calls.length).toBeLessThanOrEqual(2)
    server.calls.length = 0
    await sync.sync()
    expect(server.calls).toEqual(['GET'])
  })

  it('does not count a window writing back a value it was just given as an edit', async () => {
    const server = fakeServer({
      revision: 1,
      values: { theme: 'light' },
      updatedAt: { theme: 500 }
    })
    const clock = { t: 1000 }
    const pc = computer(server, { theme: 'dark' }, clock)
    const apply = pc.deps.applySettings
    // The window echoes the new value back through Settings once main has applied it.
    pc.deps.applySettings = async (updates) => {
      await apply(updates)
      setTimeout(() => pc.set({ ...updates }), 0)
    }
    const sync = new OctotekSettingsSync(pc.deps)
    sync.start()
    await sync.sync()
    await new Promise((resolve) => setTimeout(resolve, 10))
    await sync.sync()
    expect(server.calls).not.toContain('PUT')
    expect(server.doc.updatedAt.theme).toBe(500)
    sync.stop()
  })

  it('caps trips to the account even if something keeps asking to sync', async () => {
    const server = fakeServer()
    const clock = { t: 1000 }
    const pc = computer(server, { theme: 'dark' }, clock)
    for (let index = 0; index < 30; index += 1) {
      await pc.sync.sync()
    }
    expect(server.calls.filter((call) => call === 'GET').length).toBe(20)
    expect(await pc.sync.sync()).toBe('waiting')
    clock.t += 10 * 60_000
    expect(await pc.sync.sync()).toBe('in-sync')
    pc.sync.stop()
  })
})
