// OctoTEK: projects follow the account. Each git project's name, color and remote go in the
// settings copy; another computer adds it when the same repo is already on disk, else offers it.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'
import {
  parseSyncedProjects,
  type MissingSyncedProject,
  type SyncedProjects
} from '../../../shared/octotek/project-sync'
import { sameJson } from '../../../shared/octotek/stable-json'
import {
  emptyProjectSyncState,
  missingProjects,
  viewLocalProjects,
  type LocalProject,
  type ProjectLook,
  type ProjectSyncState
} from './project-sync-plan'

/** A project on this computer, as far as sync cares. */
export type ProjectRecord = {
  path: string
  displayName: string
  badgeColor?: string
  addedAt: number
  /** Known remote, or undefined to look it up. */
  remote?: { canonicalKey: string; remoteUrl: string } | null
}

export type ProjectSyncDeps = {
  statePath: string
  homeDir: string
  /** Local git projects (not folders, not SSH or other hosts). */
  listProjects(): ProjectRecord[]
  /** The repo's remote at a path, or null when it has none or isn't a repo. */
  readRemote(path: string): Promise<{ canonicalKey: string; remoteUrl: string } | null>
  /** Adds a project at a path; false when it couldn't. */
  addProject(path: string, name: string): Promise<boolean>
  now?: () => number
  log?: (message: string, error?: unknown) => void
}

export const PROJECT_SYNC_STATE_FILE = 'octotek-project-sync.json'

export function projectSyncStatePath(userDataPath: string): string {
  return join(userDataPath, PROJECT_SYNC_STATE_FILE)
}

async function readState(path: string): Promise<ProjectSyncState> {
  try {
    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
    const raw: Record<string, unknown> =
      typeof parsed === 'object' && parsed !== null ? { ...parsed } : {}
    const present: Record<string, ProjectLook> = {}
    if (typeof raw.present === 'object' && raw.present !== null) {
      for (const [key, look] of Object.entries(raw.present)) {
        const value: Record<string, unknown> =
          typeof look === 'object' && look !== null ? { ...look } : {}
        if (typeof value.name === 'string') {
          present[key] = {
            name: value.name,
            ...(typeof value.color === 'string' ? { color: value.color } : {})
          }
        }
      }
    }
    return {
      ...(typeof raw.userId === 'string' ? { userId: raw.userId } : {}),
      known: parseSyncedProjects(raw.known),
      present,
      dismissed: Array.isArray(raw.dismissed)
        ? raw.dismissed.filter((key): key is string => typeof key === 'string')
        : []
    }
  } catch {
    return emptyProjectSyncState()
  }
}

/** Home-relative with `/`, so a Mac path can be tried on Windows and back. */
export function projectPathHint(homeDir: string, path: string): string | undefined {
  const inside = relative(homeDir, path)
  if (!inside || inside.startsWith('..') || inside.includes(':')) {
    return undefined
  }
  return inside.split(sep).join('/')
}

export class OctotekProjectSync {
  private state: ProjectSyncState = emptyProjectSyncState()
  private local: LocalProject[] = []
  private view: SyncedProjects | null = null
  private readonly loaded: Promise<void>
  private saving: Promise<void>
  private readonly remotes = new Map<string, { canonicalKey: string; remoteUrl: string } | null>()
  private readonly listeners = new Set<(projects: SyncedProjects) => void>()
  private readonly now: () => number
  private refreshing: Promise<void> | null = null

  constructor(private readonly deps: ProjectSyncDeps) {
    this.now = deps.now ?? Date.now
    this.loaded = readState(deps.statePath).then((stored) => {
      this.state = stored
    })
    this.saving = this.loaded
  }

  /** This computer's view for the settings copy; null until the first look finished. */
  projectsFor(userId: string | undefined): SyncedProjects | null {
    if (!this.view) {
      return null
    }
    const { projects, present } = viewLocalProjects(this.state, this.local, userId, this.now())
    if (userId && this.state.userId !== userId) {
      const fresh = this.state.userId ? emptyProjectSyncState() : this.state
      this.state = { ...fresh, userId, known: projects, present }
      void this.save()
    }
    return projects
  }

  onChange(listener: (projects: SyncedProjects) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Re-reads this computer's projects; tells listeners when that changes the view. */
  refresh(): Promise<void> {
    this.refreshing ??= this.look().finally(() => {
      this.refreshing = null
    })
    return this.refreshing
  }

  private async look(): Promise<void> {
    await this.loaded
    const local: LocalProject[] = []
    for (const project of this.deps.listProjects()) {
      const remote = await this.remoteOf(project)
      if (!remote) {
        continue
      }
      const pathHint = projectPathHint(this.deps.homeDir, project.path)
      local.push({
        key: remote.canonicalKey,
        remoteUrl: remote.remoteUrl,
        name: project.displayName,
        ...(project.badgeColor ? { color: project.badgeColor } : {}),
        ...(pathHint ? { pathHint } : {}),
        addedAt: project.addedAt
      })
    }
    this.local = local
    const { projects, present } = viewLocalProjects(
      this.state,
      local,
      this.state.userId,
      this.now()
    )
    const changed = !sameJson(projects, this.view)
    this.view = projects
    this.state = { ...this.state, known: projects, present }
    void this.save()
    if (changed) {
      for (const listener of this.listeners) {
        listener(projects)
      }
    }
  }

  private async remoteOf(
    project: ProjectRecord
  ): Promise<{ canonicalKey: string; remoteUrl: string } | null> {
    if (project.remote !== undefined) {
      return project.remote
    }
    if (!this.remotes.has(project.path)) {
      this.remotes.set(project.path, await this.deps.readRemote(project.path))
    }
    return this.remotes.get(project.path) ?? null
  }

  /** Takes on the account's merged list, then adds any that already sit at the same place here. */
  async apply(value: unknown, userId: string | undefined): Promise<void> {
    await this.loaded
    const known = parseSyncedProjects(value)
    const present = Object.fromEntries(
      this.local.map((project) => [
        project.key,
        { name: project.name, ...(project.color ? { color: project.color } : {}) }
      ])
    )
    this.state = {
      ...(userId ? { userId } : {}),
      known,
      present,
      dismissed: this.state.userId === userId ? this.state.dismissed : []
    }
    this.view = known
    await this.save()
    let added = false
    for (const missing of this.missing()) {
      added = (await this.adoptInPlace(missing.key)) || added
    }
    if (added) {
      await this.refresh()
    }
  }

  private async adoptInPlace(key: string): Promise<boolean> {
    const entry = this.state.known[key]
    if (!entry?.pathHint) {
      return false
    }
    const path = join(this.deps.homeDir, ...entry.pathHint.split('/'))
    const remote = await this.deps.readRemote(path).catch(() => null)
    if (remote?.canonicalKey !== key) {
      return false
    }
    try {
      return await this.deps.addProject(path, entry.name)
    } catch (error) {
      this.deps.log?.(`could not add ${entry.name}`, error)
      return false
    }
  }

  missing(): MissingSyncedProject[] {
    return missingProjects(
      this.state.known,
      new Set(this.local.map((project) => project.key)),
      this.state.dismissed
    )
  }

  /** How many of this computer's projects follow the account. */
  count(): number {
    return new Set(this.local.map((project) => project.key)).size
  }

  async dismiss(key: string): Promise<void> {
    await this.loaded
    if (!this.state.dismissed.includes(key)) {
      this.state = { ...this.state, dismissed: [...this.state.dismissed, key] }
      await this.save()
    }
  }

  private save(): Promise<void> {
    const snapshot = this.state
    this.saving = this.saving
      .then(async () => {
        await mkdir(dirname(this.deps.statePath), { recursive: true })
        const temp = `${this.deps.statePath}.tmp`
        await writeFile(temp, `${JSON.stringify(snapshot, null, 2)}\n`, { mode: 0o600 })
        await rename(temp, this.deps.statePath)
      })
      .catch((error: unknown) => this.deps.log?.('could not save project sync state', error))
    return this.saving
  }
}
