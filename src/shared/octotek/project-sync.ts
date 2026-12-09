// OctoTEK: projects that follow the account, keyed by their git remote, kept in the settings copy.
import { z } from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'

/** The settings-copy key holding the account's projects. */
export const OCTOTEK_PROJECTS_SYNC_KEY = 'octotekProjects'
const MAX_SYNCED_PROJECTS = 500

const SyncedProjectSchema = lazyZodSchema(() =>
  z.object({
    remoteUrl: z.string().min(1).max(2048),
    name: z.string().max(200),
    color: z.string().max(64).optional().catch(undefined),
    /** Where it lived, relative to the home folder with `/` separators, when it lived there. */
    pathHint: z.string().max(1024).optional().catch(undefined),
    updatedAt: z.number().int().nonnegative(),
    removed: z.literal(true).optional().catch(undefined)
  })
)

export type SyncedProject = z.infer<typeof SyncedProjectSchema>
/** By the remote's canonical key (`github.com/owner/repo`). */
export type SyncedProjects = Record<string, SyncedProject>

/** Keeps the entries this build understands; anything else is dropped, never thrown. */
export function parseSyncedProjects(value: unknown): SyncedProjects {
  const projects: SyncedProjects = {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return projects
  }
  for (const [key, entry] of Object.entries(value)) {
    if (Object.keys(projects).length >= MAX_SYNCED_PROJECTS || !key || key.length > 512) {
      continue
    }
    const parsed = SyncedProjectSchema.safeParse(entry)
    if (parsed.success) {
      projects[key] = parsed.data
    }
  }
  return projects
}

/** Union of both; per project the newer change wins, and a tie goes to `theirs`. */
export function mergeSyncedProjects(mine: SyncedProjects, theirs: SyncedProjects): SyncedProjects {
  const merged: SyncedProjects = { ...mine }
  for (const [key, entry] of Object.entries(theirs)) {
    const here = merged[key]
    if (!here || entry.updatedAt >= here.updatedAt) {
      merged[key] = entry
    }
  }
  return Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)))
}

/** A project another computer has that this one lacks, for Settings to offer. */
export type MissingSyncedProject = {
  key: string
  name: string
  remoteUrl: string
  color?: string
}
