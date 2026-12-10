/** Everything the service reads from its environment. Set these in Cloudflare (Settings > Variables and Secrets). */
export type LoginConfig = {
  /** Public address of this service (no trailing slash); empty means the address requests arrive at. */
  publicUrl: string
  supabaseUrl: string
  /** Publishable key (sb_publishable_..., or the legacy anon key): sent with a user's own token,
   * so row level security applies. */
  supabaseAnonKey: string
  /** Secret key (sb_secret_..., or the legacy service_role key): only used for the short-lived
   * sign-in request and code tables. */
  supabaseServiceRoleKey: string
  /** Long random string; seals the Supabase tokens held for the minute between browser and app. */
  codeSecret: string
  /** The desktop app's public client id. */
  clientId: string
  /** Short address for share links (https://share.octotek.io/<slug>); empty keeps <publicUrl>/a/<slug>. */
  shareUrl: string
  /** `iss` of the relay and connector tokens this service mints. Fixed, so a token reads the same
   * whichever address (workers.dev, login.octotek.io) the app asked; the relay and connector check it. */
  tokenIssuer: string
  /** Own address for the staff portal (https://admin.octotek.io); empty keeps it at <host>/admin. */
  adminUrl: string
  /** Extra sign-in buttons shown under the email form, e.g. ["github", "google"]. */
  oauthProviders: OAuthProvider[]
}

export type OAuthProvider = 'github' | 'google'

const PROVIDERS: readonly OAuthProvider[] = ['github', 'google']

function required(env: Record<string, string | undefined>, ...names: string[]): string {
  for (const name of names) {
    const value = env[name]?.trim()
    if (value) {
      return value
    }
  }
  throw new Error(`missing_env_${names[0]}`)
}

/** The issuer the relay (RELAY_AUTH_ISSUER) and connector (LOGIN_ISSUER) were set up with. */
export const DEFAULT_TOKEN_ISSUER = 'https://octotek-login.mabast-cea.workers.dev'

export function readLoginConfig(
  env: Record<string, string | undefined> = process.env
): LoginConfig {
  const providers = (env.OCTOTEK_OAUTH_PROVIDERS ?? '')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p): p is OAuthProvider => (PROVIDERS as readonly string[]).includes(p))
  return {
    publicUrl: (env.OCTOTEK_PUBLIC_URL ?? '').trim().replace(/\/+$/, ''),
    supabaseUrl: required(env, 'SUPABASE_URL').replace(/\/+$/, ''),
    supabaseAnonKey: required(env, 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY'),
    supabaseServiceRoleKey: required(env, 'SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY'),
    codeSecret: required(env, 'OCTOTEK_CODE_SECRET'),
    clientId: env.OCTOTEK_CLIENT_ID?.trim() || 'octotek-desktop',
    shareUrl: (env.OCTOTEK_SHARE_URL ?? 'https://share.octotek.io').trim().replace(/\/+$/, ''),
    tokenIssuer: (env.OCTOTEK_TOKEN_ISSUER?.trim() || DEFAULT_TOKEN_ISSUER).replace(/\/+$/, ''),
    adminUrl: (env.OCTOTEK_ADMIN_URL ?? '').trim().replace(/\/+$/, ''),
    oauthProviders: [...new Set(providers)]
  }
}
