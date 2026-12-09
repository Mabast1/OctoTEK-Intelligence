import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mergeSyncedProjects, type SyncedProjects } from '../../../shared/octotek/project-sync'
import { OctotekProjectSync, type ProjectRecord } from './project-sync-host'

const HOME = '/home/me'
const remoteOf = (name: string) => ({
  canonicalKey: `github.com/acme/${name}`,
  remoteUrl: `https://github.com/acme/${name}.git`
})

function computer(clock: { t: number }) {
  const projects: ProjectRecord[] = []
  /** Clones on disk, registered or not. */
  const disk = new Map<string, string>()
  const sync = new OctotekProjectSync({
    statePath: join(mkdtempSync(join(tmpdir(), 'octotek-projects-')), 'state.json'),
    homeDir: HOME,
    listProjects: () => projects,
    readRemote: async (path) => {
      const name = disk.get(path)
      return name ? remoteOf(name) : null
    },
    addProject: async (path, displayName) => {
      projects.push({ path, displayName, addedAt: clock.t })
      return true
    },
    now: () => clock.t
  })
  return {
    sync,
    projects,
    clone: (name: string, register: boolean) => {
      const path = `${HOME}/code/${name}`
      disk.set(path, name)
      if (register) {
        projects.push({ path, displayName: name, addedAt: clock.t })
      }
    },
    remove: (name: string) => {
      const index = projects.findIndex((project) => project.path.endsWith(`/${name}`))
      projects.splice(index, 1)
    }
  }
}

/** One settings-sync exchange, as the settings merge does it for the projects key. */
async function exchange(account: { projects: SyncedProjects }, pc: ReturnType<typeof computer>) {
  await pc.sync.refresh()
  const merged = mergeSyncedProjects(pc.sync.projectsFor('user-1') ?? {}, account.projects)
  account.projects = merged
  await pc.sync.apply(merged, 'user-1')
}

describe('project sync', () => {
  it('adds a project found in the same place, offers the rest, and never removes one elsewhere', async () => {
    const clock = { t: 1000 }
    const account: { projects: SyncedProjects } = { projects: {} }
    const mac = computer(clock)
    const windows = computer(clock)
    mac.clone('octocrm', true)
    mac.clone('hala-med', true)
    windows.clone('octocrm', false)

    await exchange(account, mac)
    await exchange(account, windows)
    expect(windows.projects.map((project) => project.displayName)).toEqual(['octocrm'])
    expect(windows.sync.missing().map((project) => project.key)).toEqual([
      'github.com/acme/hala-med'
    ])

    clock.t = 2000
    mac.remove('octocrm')
    mac.remove('hala-med')
    await exchange(account, mac)
    await exchange(account, windows)
    expect(windows.sync.missing()).toEqual([])
    expect(windows.projects.map((project) => project.displayName)).toEqual(['octocrm'])

    // Still there on Windows, so it is not offered back to the Mac either.
    expect(mac.sync.missing()).toEqual([])
  })

  it('keeps projects from a different account out of this one', async () => {
    const clock = { t: 1000 }
    const pc = computer(clock)
    pc.clone('octocrm', true)
    await pc.sync.refresh()
    await pc.sync.apply(
      { 'github.com/acme/secret': { ...remoteOf('secret'), name: 'secret', updatedAt: 1 } },
      'user-1'
    )
    pc.remove('octocrm')
    await pc.sync.refresh()
    expect(Object.keys(pc.sync.projectsFor('user-2') ?? {})).toEqual([])
  })
})
