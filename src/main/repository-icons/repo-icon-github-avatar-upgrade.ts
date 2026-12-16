import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { getRepoExecutionHostId } from '../../shared/execution-host/execution-host'
import type { Repo } from '../../shared/repository/repo-types'
import type { RuntimeStore } from '../runtime/construction/runtime-store-contract'
import { resolveFilesystemRouteForHost } from '../providers/execution-host-provider-dispatch'
import { wslDistroForPath } from '../wsl/filesystem/wsl-unc-access-gate'
import { detectRepoFileIcon } from './repo-icon-file-detection'

// Bump to re-check every project after the detector learns new file types or paths.
const UPGRADE_VERSION = 1
const MARKER_FILE_NAME = 'repo-icon-local-upgrade.json'

type UpgradeMarker = { version: number; checked: string[] }

function isAutomaticIconCandidate(repo: Repo): boolean {
  return (
    repo.repoIcon === undefined ||
    (repo.repoIcon?.type === 'image' && repo.repoIcon.source === 'github')
  )
}

async function readMarker(path: string): Promise<Set<string>> {
  try {
    const marker = JSON.parse(await readFile(path, 'utf8')) as Partial<UpgradeMarker>
    return marker.version === UPGRADE_VERSION && Array.isArray(marker.checked)
      ? new Set(marker.checked.filter((id): id is string => typeof id === 'string'))
      : new Set()
  } catch {
    return new Set()
  }
}

async function writeMarker(path: string, checked: Set<string>): Promise<void> {
  const marker: UpgradeMarker = { version: UPGRADE_VERSION, checked: [...checked] }
  await mkdir(dirname(path), { recursive: true })
  await writeFile(`${path}.tmp`, JSON.stringify(marker))
  await rename(`${path}.tmp`, path)
}

async function defaultMarkerPath(): Promise<string> {
  const { app } = await import('electron')
  return join(app.getPath('userData'), MARKER_FILE_NAME)
}

/**
 * Projects added before the repo's own favicon/logo could be found kept the GitHub owner avatar.
 * Check each one once; a later manual pick of the avatar is never overridden.
 */
export async function upgradeGitHubAvatarsToRepoFileIcons(
  store: Pick<RuntimeStore, 'getRepos' | 'getRepo' | 'updateRepo'> | null,
  markerPath?: string
): Promise<boolean> {
  if (!store) {
    return false
  }
  const path = markerPath ?? (await defaultMarkerPath())
  const checked = await readMarker(path)
  let changed = false
  let checkedAny = false
  for (const repo of store.getRepos()) {
    if (checked.has(repo.id) || !isAutomaticIconCandidate(repo) || wslDistroForPath(repo.path)) {
      continue
    }
    const route = resolveFilesystemRouteForHost(getRepoExecutionHostId(repo))
    if (route.kind !== 'local') {
      continue
    }
    checked.add(repo.id)
    checkedAny = true
    let icon: Repo['repoIcon'] | null = null
    try {
      icon = await detectRepoFileIcon(repo.path, route)
    } catch {
      continue
    }
    const current = store.getRepo(repo.id)
    if (icon && current && current.path === repo.path && isAutomaticIconCandidate(current)) {
      changed = !!store.updateRepo(current, { repoIcon: icon }) || changed
    }
  }
  if (checkedAny) {
    await writeMarker(path, checked).catch(() => {})
  }
  return changed
}
