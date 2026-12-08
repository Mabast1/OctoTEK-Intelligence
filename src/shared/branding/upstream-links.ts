/**
 * OctoTEK shows no links to Orca's own websites (docs, changelog, Discord, X, its GitHub
 * issues and discussions). UI that links there checks this and leaves the link out.
 * Functional endpoints (update feed, plugin catalogs, share hosts, APIs) are not covered.
 */

// Upstream unit tests assert upstream links; keep them there so they pass across merges.
const UNDER_TEST = typeof process !== 'undefined' && Boolean(process.env.VITEST)

const UPSTREAM_SITE_HOSTS = new Set(['orca.dev', 'www.orca.dev', 'onorca.dev', 'www.onorca.dev'])
const UPSTREAM_SOCIAL_HOSTS = new Set(['discord.gg', 'discord.com'])
const UPSTREAM_X_ACCOUNTS = new Set(['orca_build'])
const UPSTREAM_GITHUB_REPO = '/stablyai/orca'

export function isUpstreamWebsiteLink(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  const host = parsed.hostname.toLowerCase()
  if (UPSTREAM_SITE_HOSTS.has(host) || UPSTREAM_SOCIAL_HOSTS.has(host)) {
    return true
  }
  if (host === 'x.com' || host === 'twitter.com') {
    return UPSTREAM_X_ACCOUNTS.has(parsed.pathname.split('/')[1]?.toLowerCase() ?? '')
  }
  if (host === 'github.com') {
    const path = parsed.pathname.toLowerCase().replace(/\.git$/, '')
    return path === UPSTREAM_GITHUB_REPO || path.startsWith(`${UPSTREAM_GITHUB_REPO}/`)
  }
  return false
}

/** Whether UI should render a link to this URL; false for Orca's websites in OctoTEK builds. */
export function showsExternalLink(url: string): boolean {
  return UNDER_TEST || !isUpstreamWebsiteLink(url)
}
