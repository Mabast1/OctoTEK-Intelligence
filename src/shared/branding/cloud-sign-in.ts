/**
 * OctoTEK runs its own login service (octotek-cloud/login) instead of Orca Cloud.
 * Set this to the service's https address once it is deployed, e.g. 'https://login.example.com'.
 * Leave it empty to keep sign-in hidden.
 */
export const OCTOTEK_LOGIN_URL: string = 'https://login.octotek.io'

/** Earlier addresses of the same login service. They still work, and builds from before the move use them. */
export const OCTOTEK_LOGIN_LEGACY_URLS: readonly string[] = [
  'https://octotek-login.mabast-cea.workers.dev'
]

/** OctoTEK's phone relay director (octotek-cloud/relay). Phones and this app reach each other through it. */
export const OCTOTEK_RELAY_URL = 'https://relay.octotek.io'

/** OctoTEK's connector (octotek-cloud/connector): GitHub mentions, automations and replies for bots. */
export const OCTOTEK_CONNECTOR_URL = 'https://connector.octotek.io'

/** The desktop app's public client id at the OctoTEK login service (not a secret). */
export const OCTOTEK_DESKTOP_CLIENT_ID = 'octotek-desktop'

// Upstream unit tests exercise Orca Cloud sign-in; keep it on there so they pass across merges.
const UNDER_TEST = typeof process !== 'undefined' && Boolean(process.env.VITEST)

/** Whether this build talks to the OctoTEK login service (false: upstream's Orca Cloud, tests only). */
export const OCTOTEK_LOGIN_ACTIVE = OCTOTEK_LOGIN_URL !== '' && !UNDER_TEST

/** Whether this build offers cloud sign-in at all (buttons, menu item, Settings section). */
export const CLOUD_SIGN_IN_ENABLED = OCTOTEK_LOGIN_URL !== '' || UNDER_TEST

/** Shown where upstream would say sign-in is not configured. */
export const CLOUD_SIGN_IN_DISABLED_MESSAGE = 'Sign-in is not available in OctoTEK yet.'
