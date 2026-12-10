import { describe, expect, it } from 'vitest'
import { mergeSyncedSettings } from './settings-sync-merge'

const empty = { revision: 0, values: {}, updatedAt: {} }

describe('mergeSyncedSettings', () => {
  it('uploads this computer as the first saved copy, at stamp 0 when never changed here', () => {
    const result = mergeSyncedSettings(
      { theme: 'dark', terminalFontSize: 13, workspaceDir: '/x' },
      {},
      empty
    )
    expect(result.apply).toEqual({})
    expect(result.needsUpload).toBe(true)
    expect(result.merged.values).toEqual({ theme: 'dark', terminalFontSize: 13 })
    expect(result.merged.updatedAt).toEqual({ theme: 0, terminalFontSize: 0 })
  })

  it('gives a fresh computer the account look', () => {
    const remote = {
      revision: 3,
      values: { theme: 'light', terminalFontSize: 15 },
      updatedAt: { theme: 0, terminalFontSize: 50 }
    }
    const result = mergeSyncedSettings({ theme: 'dark', terminalFontSize: 13 }, {}, remote)
    expect(result.apply).toEqual({ theme: 'light', terminalFontSize: 15 })
    expect(result.needsUpload).toBe(false)
  })

  it('keeps the newer change per key from each side', () => {
    const remote = {
      revision: 4,
      values: { theme: 'light', terminalFontSize: 15 },
      updatedAt: { theme: 100, terminalFontSize: 100 }
    }
    const result = mergeSyncedSettings(
      { theme: 'dark', terminalFontSize: 18 },
      { terminalFontSize: 200 },
      remote
    )
    expect(result.apply).toEqual({ theme: 'light' })
    expect(result.needsUpload).toBe(true)
    expect(result.merged.values).toEqual({ theme: 'light', terminalFontSize: 18 })
    expect(result.merged.updatedAt).toEqual({ theme: 100, terminalFontSize: 200 })
  })

  it('is in sync when both sides match', () => {
    const remote = { revision: 2, values: { theme: 'dark' }, updatedAt: { theme: 7 } }
    const result = mergeSyncedSettings({ theme: 'dark' }, { theme: 7 }, remote)
    expect(result).toEqual({
      apply: {},
      merged: { values: { theme: 'dark' }, updatedAt: { theme: 7 } },
      needsUpload: false
    })
  })

  it('compares structured values by content', () => {
    const notifications = { enabled: true, sound: 'chime' }
    const remote = {
      revision: 1,
      values: { notifications: { ...notifications } },
      updatedAt: { notifications: 5 }
    }
    const result = mergeSyncedSettings({ notifications }, { notifications: 5 }, remote)
    expect(result.apply).toEqual({})
    expect(result.needsUpload).toBe(false)
  })

  it('never syncs keys outside the list, even if the account copy has them', () => {
    const remote = {
      revision: 1,
      values: { workspaceDir: '/evil', httpProxyUrl: 'http://x' },
      updatedAt: { workspaceDir: 9 }
    }
    const result = mergeSyncedSettings({ workspaceDir: '/mine' }, {}, remote)
    expect(result.apply).toEqual({})
  })

  it("keeps both computers' projects and restores them after an older build drops the list", () => {
    const project = (name: string, updatedAt: number) => ({
      remoteUrl: `https://github.com/acme/${name}.git`,
      name,
      updatedAt
    })
    const remote = {
      revision: 2,
      values: { octotekProjects: { 'github.com/acme/b': project('b', 5) } },
      updatedAt: {}
    }
    const local = { octotekProjects: { 'github.com/acme/a': project('a', 7) } }
    const result = mergeSyncedSettings(local, {}, remote)
    const both = {
      'github.com/acme/a': project('a', 7),
      'github.com/acme/b': project('b', 5)
    }
    expect(result.merged.values.octotekProjects).toEqual(both)
    expect(result.apply.octotekProjects).toEqual(both)
    expect(result.needsUpload).toBe(true)

    const droppedByOlderBuild = mergeSyncedSettings({ octotekProjects: both }, {}, empty)
    expect(droppedByOlderBuild.needsUpload).toBe(true)
    expect(droppedByOlderBuild.merged.values.octotekProjects).toEqual(both)
  })

  it('treats the same projects and settings in another key order as in sync', () => {
    const project = (name: string, updatedAt: number) => ({
      remoteUrl: `https://github.com/acme/${name}.git`,
      name,
      updatedAt
    })
    const local = {
      notifications: { enabled: true, agentTaskComplete: false },
      octotekProjects: {
        'github.com/acme/app': project('app', 7),
        'github.com/acme/b': project('b', 5)
      }
    }
    // As jsonb hands it back: shorter keys first, at every level.
    const remote = {
      revision: 4,
      values: {
        notifications: { enabled: true, agentTaskComplete: false },
        octotekProjects: {
          'github.com/acme/b': {
            name: 'b',
            remoteUrl: 'https://github.com/acme/b.git',
            updatedAt: 5
          },
          'github.com/acme/app': {
            name: 'app',
            remoteUrl: 'https://github.com/acme/app.git',
            updatedAt: 7
          }
        }
      },
      updatedAt: { notifications: 3, octotekProjects: 7 }
    }
    const result = mergeSyncedSettings(local, { notifications: 3, octotekProjects: 7 }, remote)
    expect(result.apply).toEqual({})
    expect(result.needsUpload).toBe(false)
  })
})
