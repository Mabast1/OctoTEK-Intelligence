import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { OctotekSettingsSync, type SettingsSyncDeps } from './settings-sync-service'

type Doc = { revision: number; values: Record<string, unknown>; updatedAt: Record<string, number> }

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
      doc = { revision: doc.revision + 1, values: body.values, updatedAt: body.updatedAt }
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
})
