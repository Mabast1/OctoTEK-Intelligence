// What this computer says about its projects, and which of the account's it still lacks.
import type {
  MissingSyncedProject,
  SyncedProject,
  SyncedProjects
} from '../../../shared/octotek/project-sync'

/** A git project on this computer with a remote. */
export type LocalProject = {
  key: string
  remoteUrl: string
  name: string
  color?: string
  pathHint?: string
  addedAt: number
}

export type ProjectLook = { name: string; color?: string }

export type ProjectSyncState = {
  /** The account `known` came from. */
  userId?: string
  /** The account's projects as of the last sync. */
  known: SyncedProjects
  /** What this computer had at the last look, to tell its own edits and removals apart. */
  present: Record<string, ProjectLook>
  /** Projects from other computers this one was told not to offer. */
  dismissed: string[]
}

export const emptyProjectSyncState = (): ProjectSyncState => ({
  known: {},
  present: {},
  dismissed: []
})

function entryFor(project: LocalProject, updatedAt: number): SyncedProject {
  return {
    remoteUrl: project.remoteUrl,
    name: project.name,
    ...(project.color ? { color: project.color } : {}),
    ...(project.pathHint ? { pathHint: project.pathHint } : {}),
    updatedAt
  }
}

/**
 * This computer's view of the account's projects. A project removed elsewhere stays removed unless
 * it was added here after that; removing one here marks it removed, which only stops the offer.
 */
export function viewLocalProjects(
  state: ProjectSyncState,
  local: LocalProject[],
  userId: string | undefined,
  now: number
): { projects: SyncedProjects; present: Record<string, ProjectLook> } {
  // A first sign-in keeps what this computer had; a different account starts afresh.
  const sameAccount = !state.userId || !userId || state.userId === userId
  const known = sameAccount ? state.known : {}
  const previous = sameAccount ? state.present : {}
  const projects: SyncedProjects = { ...known }
  const present: Record<string, ProjectLook> = {}
  for (const project of local) {
    if (present[project.key]) {
      continue
    }
    present[project.key] = {
      name: project.name,
      ...(project.color ? { color: project.color } : {})
    }
    const entry = known[project.key]
    const before = previous[project.key]
    if (!entry) {
      projects[project.key] = entryFor(project, now)
    } else if (entry.removed) {
      if (project.addedAt > entry.updatedAt) {
        projects[project.key] = entryFor(project, now)
      }
    } else if (before && (before.name !== project.name || before.color !== project.color)) {
      projects[project.key] = {
        ...entryFor({ ...project, pathHint: entry.pathHint ?? project.pathHint }, now)
      }
    }
  }
  for (const key of Object.keys(previous)) {
    const entry = projects[key]
    if (!present[key] && entry && !entry.removed) {
      projects[key] = { ...entry, removed: true, updatedAt: now }
    }
  }
  return { projects, present }
}

/** The account's projects this computer lacks and wasn't told to skip. */
export function missingProjects(
  known: SyncedProjects,
  presentKeys: ReadonlySet<string>,
  dismissed: readonly string[]
): MissingSyncedProject[] {
  const skip = new Set(dismissed)
  return Object.entries(known)
    .filter(([key, entry]) => !entry.removed && !presentKeys.has(key) && !skip.has(key))
    .map(([key, entry]) => ({
      key,
      name: entry.name,
      remoteUrl: entry.remoteUrl,
      ...(entry.color ? { color: entry.color } : {})
    }))
}
