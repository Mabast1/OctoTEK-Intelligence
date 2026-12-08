/** Everything the service reads from its environment. Set these in the Vercel project. */
export type LoginConfig = {
  /** Public address of this service, e.g. https://login.octotek.example (no trailing slash). */
  publicUrl: string
  supabaseUrl: string
  /** Public anon key: used with a user's own token so row level security applies. */
  supabaseAnonKey: string
  /** Service role key: only used for the short-lived sign-in request and code tables. */
  supabaseServiceRoleKey: string
  /** Long random string; seals the Supabase tokens held for the minute between browser and app. */
  codeSecret: string
  /** The desktop app's public client id. */
  clientId: string
  /** Extra sign-in buttons shown under the email form, e.g. ["github", "google"]. */
  oauthProviders: OAuthProvider[]
}

export type OAuthProvider = 'github' | 'google'

const PROVIDERS: readonly OAuthProvider[] = ['github', 'google']

function required(env: Record<string, string | undefined>, name: string): string {
  const value = env[name]?.trim()
  if (!value) {
    throw new Error(`missing_env_${name}`)
  }
  return value
}

export function readLoginConfig(
  env: Record<string, string | undefined> = process.env
): LoginConfig {
  const providers = (env.OCTOTEK_OAUTH_PROVIDERS ?? '')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p): p is OAuthProvider => (PROVIDERS as readonly string[]).includes(p))
  return {
    publicUrl: required(env, 'OCTOTEK_PUBLIC_URL').replace(/\/+$/, ''),
    supabaseUrl: required(env, 'SUPABASE_URL').replace(/\/+$/, ''),
    supabaseAnonKey: required(env, 'SUPABASE_ANON_KEY'),
    supabaseServiceRoleKey: required(env, 'SUPABASE_SERVICE_ROLE_KEY'),
    codeSecret: required(env, 'OCTOTEK_CODE_SECRET'),
    clientId: env.OCTOTEK_CLIENT_ID?.trim() || 'octotek-desktop',
    oauthProviders: [...new Set(providers)]
  }
}
