import { readFile } from 'node:fs/promises'
import type { OrcaProfileCloudSummary } from '../../../shared/orca-profiles/orca-profiles'
import type { ActiveOrcaProfileState } from '../../orca-profiles/profile-index-store'
import { getOrcaProfileIndexPath } from '../../orca-profiles/profile-storage-paths'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** The startup profile with its sign-in re-read without blocking, since sign-in and sign-out change it. */
export async function readSyncActiveProfile(
  base: ActiveOrcaProfileState,
  userDataPath: string
): Promise<ActiveOrcaProfileState> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(getOrcaProfileIndexPath(userDataPath), 'utf8'))
  } catch {
    return base
  }
  const profiles = isRecord(raw) && Array.isArray(raw.profiles) ? raw.profiles : []
  const stored = profiles.find((entry) => isRecord(entry) && entry.id === base.profile.id)
  if (!isRecord(stored)) {
    return base
  }
  const cloud = stored.cloud
  if (cloud !== undefined && !(isRecord(cloud) && typeof cloud.userId === 'string')) {
    return base
  }
  const { cloud: _stale, ...profile } = base.profile
  if (!cloud) {
    return { ...base, profile }
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: checked above to be an object with a string userId, as the profile index writes it.
  const fresh = cloud as OrcaProfileCloudSummary
  return { ...base, profile: { ...profile, cloud: fresh } }
}
