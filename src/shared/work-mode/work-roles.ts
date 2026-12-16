import type { WorkMode, WorkRoleColleaguePackId, WorkRoleId } from './work-mode-types'

export type WorkRole = {
  id: WorkRoleId
  /** The mode picking this role turns on. */
  defaultMode: WorkMode
  /** Starter colleagues this role offers once its pack ships; null keeps the role pack-free. */
  colleaguePack: WorkRoleColleaguePackId | null
}

// Order is the picker's order: developers first, catch-all last.
export const WORK_ROLES: readonly WorkRole[] = [
  { id: 'developer', defaultMode: 'developer', colleaguePack: null },
  { id: 'engineering', defaultMode: 'simple', colleaguePack: 'engineering' },
  { id: 'design', defaultMode: 'simple', colleaguePack: 'design' },
  { id: 'sales', defaultMode: 'simple', colleaguePack: 'sales' },
  { id: 'finance', defaultMode: 'simple', colleaguePack: 'finance' },
  { id: 'it', defaultMode: 'simple', colleaguePack: 'it' },
  { id: 'other', defaultMode: 'simple', colleaguePack: null }
]

const ROLE_BY_ID = new Map<string, WorkRole>(WORK_ROLES.map((role) => [role.id, role]))

export function readWorkRole(value: unknown): WorkRole | null {
  return typeof value === 'string' ? (ROLE_BY_ID.get(value) ?? null) : null
}
