/**
 * Upstream's sign-in goes to Orca Cloud (login.onorca.dev), a service this fork does not run.
 * OctoTEK keeps it off until it has its own login service; flip this to bring it back.
 */
const OCTOTEK_CLOUD_SIGN_IN_ENABLED = false

// Upstream unit tests exercise Orca Cloud sign-in; keep it on there so they pass across merges.
const UNDER_TEST = typeof process !== 'undefined' && Boolean(process.env.VITEST)

/** Whether this build offers cloud sign-in at all (buttons, menu item, Settings section). */
export const CLOUD_SIGN_IN_ENABLED = OCTOTEK_CLOUD_SIGN_IN_ENABLED || UNDER_TEST

/** Shown where upstream would say sign-in is not configured. */
export const CLOUD_SIGN_IN_DISABLED_MESSAGE = 'Sign-in is not available in OctoTEK yet.'
