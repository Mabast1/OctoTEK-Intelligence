/** A Supabase user as the auth API returns it (only the fields we read). */
export type SupabaseUser = {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}

/** A Supabase session (token grant, OTP verify or PKCE exchange). */
export type SupabaseSession = {
  accessToken: string
  refreshToken: string
  /** Epoch ms. */
  expiresAt: number
  user: SupabaseUser
}

/** The desktop app's sign-in request, held while the browser signs in. */
export type PendingRequest = {
  id: string
  clientId: string
  redirectUri: string
  state: string
  codeChallenge: string
  nonce: string
  localProfileId: string
  /** PKCE verifier for the Supabase OAuth leg (GitHub/Google), set when a provider is picked. */
  supabaseVerifier?: string
  expiresAt: number
}

/** A one-time code the browser hands back to the app on 127.0.0.1. */
export type IssuedCode = {
  codeHash: string
  clientId: string
  redirectUri: string
  codeChallenge: string
  /** Supabase session JSON, sealed with the service's code secret. */
  sealedSession: string
  expiresAt: number
}

/** Synced settings for one user: values plus when each key last changed (epoch ms). */
export type SettingsDocument = {
  revision: number
  values: Record<string, unknown>
  updatedAt: Record<string, number>
}

export type SaveSettingsResult =
  | { status: 'saved'; document: SettingsDocument }
  | { status: 'conflict'; current: SettingsDocument }

/** One synced colleague (bot). `data` is the app's own snapshot, opaque here; null once deleted. */
export type ColleagueRecord = {
  syncId: string
  /** When its owner last changed it (epoch ms). Newest wins. */
  updatedAt: number
  deleted: boolean
  hash: string
  data: Record<string, unknown> | null
}

/** A colleague without its data, for listing what changed. */
export type ColleagueSummary = Omit<ColleagueRecord, 'data'>

export type SaveColleagueResult =
  | { status: 'saved'; colleague: ColleagueRecord }
  | { status: 'stale'; current: ColleagueRecord }

/** Supabase Auth, reduced to what the adapter needs. Errors carry the HTTP status. */
export interface AuthProvider {
  /** Emails a sign-in link (PKCE, back to `redirectTo`) and, if the template shows it, a code. */
  sendEmailCode(email: string, redirectTo: string, codeChallenge: string): Promise<void>
  verifyEmailCode(email: string, code: string): Promise<SupabaseSession>
  oauthAuthorizeUrl(provider: string, redirectTo: string, codeChallenge: string): string
  exchangeOAuthCode(authCode: string, codeVerifier: string): Promise<SupabaseSession>
  refresh(refreshToken: string): Promise<SupabaseSession>
  getUser(accessToken: string): Promise<SupabaseUser>
  updateDisplayName(accessToken: string, name: string): Promise<void>
  logout(accessToken: string): Promise<void>
}

/** Postgres tables behind the adapter. */
export interface LoginStore {
  createRequest(request: PendingRequest): Promise<void>
  getRequest(id: string): Promise<PendingRequest | null>
  setRequestVerifier(id: string, verifier: string): Promise<void>
  /** Reads and deletes in one step, so a request finishes at most once. */
  takeRequest(id: string): Promise<PendingRequest | null>
  createCode(code: IssuedCode): Promise<void>
  /** Reads and deletes in one step, so a code is redeemed at most once. */
  takeCode(codeHash: string): Promise<IssuedCode | null>
  getSettings(accessToken: string, userId: string): Promise<SettingsDocument | null>
  saveSettings(
    accessToken: string,
    baseRevision: number,
    values: Record<string, unknown>,
    updatedAt: Record<string, number>
  ): Promise<SaveSettingsResult>
  listColleagues(accessToken: string, userId: string): Promise<ColleagueSummary[]>
  getColleague(accessToken: string, userId: string, syncId: string): Promise<ColleagueRecord | null>
  /** Saves only a change newer than the stored one. */
  saveColleague(accessToken: string, colleague: ColleagueRecord): Promise<SaveColleagueResult>
}

export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string
  ) {
    super(`upstream_${status}${code ? `_${code}` : ''}`)
    this.name = 'UpstreamError'
  }
}
