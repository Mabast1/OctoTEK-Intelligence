// OctoTEK: what Settings shows about settings, colleague and project sync on this computer.
import type { MissingSyncedProject } from './project-sync'

export const OCTOTEK_SYNC_STATUS_CHANGED_CHANNEL = 'octotekSync:statusChanged'
export const OCTOTEK_SYNC_IPC_CHANNELS = [
  'octotekSync:status',
  'octotekSync:syncNow',
  'octotekSync:setEnabled',
  'octotekSync:dismissProject'
] as const

export type OctotekSyncPartOutcome =
  | 'disabled'
  | 'waiting'
  | 'signed-out'
  | 'reconnect-required'
  | 'in-sync'
  | 'updated'
  | 'failed'

export type OctotekSyncStatus = {
  /** False when this build has no OctoTEK sign-in, so Settings hides the section. */
  available: boolean
  enabled: boolean
  running: boolean
  settings: {
    outcome: OctotekSyncPartOutcome | null
    lastSyncedAt: number | null
    /** How many kinds of setting follow the account. */
    keys: number
  }
  colleagues: {
    outcome: OctotekSyncPartOutcome | null
    lastSyncedAt: number | null
    count: number
    problems: { name: string; message: string }[]
    blocked?: string
  }
  projects: {
    /** This computer's git projects that follow the account. */
    count: number
    /** The account's projects this computer lacks: Settings offers Clone or Locate. */
    missing: MissingSyncedProject[]
  }
}
