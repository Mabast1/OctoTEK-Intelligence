// The release workflow packages upstream patch N as N * 1000 + build, so 1.4.214006 carries upstream 1.4.214.
const FORK_VERSION = /^(\d+)\.(\d+)\.(\d+)(.*)$/
const FORK_BUILDS_PER_UPSTREAM_PATCH = 1000

/** The upstream Orca version a fork build carries; versions without a fork build number pass through. */
export function upstreamVersionOf(version: string): string {
  const match = FORK_VERSION.exec(version)
  if (!match) {
    return version
  }
  const [, major, minor, patch, rest] = match
  const patchNumber = Number(patch)
  if (patchNumber < FORK_BUILDS_PER_UPSTREAM_PATCH) {
    return version
  }
  return `${major}.${minor}.${Math.floor(patchNumber / FORK_BUILDS_PER_UPSTREAM_PATCH)}${rest}`
}
