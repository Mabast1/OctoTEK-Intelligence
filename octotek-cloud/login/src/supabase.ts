import type { LoginConfig } from './config'
import {
  UpstreamError,
  type AuthProvider,
  type IssuedCode,
  type LoginStore,
  type PendingRequest,
  type SaveSettingsResult,
  type SettingsDocument,
  type SupabaseSession,
  type SupabaseUser
} from './types'

type Fetch = typeof fetch

/** Legacy anon/service_role keys are JWTs; new publishable/secret keys start with sb_. */
export function isLegacyJwtKey(key: string): boolean {
  return !key.startsWith('sb_')
}

const TIMEOUT_MS = 15_000

async function call(fetchImpl: Fetch, url: string, init: RequestInit): Promise<unknown> {
  const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  const text = await response.text()
  const body: unknown = text ? safeJson(text) : null
  if (!response.ok) {
    const record = (body ?? {}) as Record<string, unknown>
    const code =
      typeof record.error_code === 'string'
        ? record.error_code
        : typeof record.error === 'string'
          ? record.error
          : typeof record.code === 'string'
            ? record.code
            : undefined
    throw new UpstreamError(response.status, code)
  }
  return body
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function toSession(value: unknown): SupabaseSession {
  const record = (value ?? {}) as Record<string, unknown>
  const user = record.user as SupabaseUser | undefined
  if (
    typeof record.access_token !== 'string' ||
    typeof record.refresh_token !== 'string' ||
    !user ||
    typeof user.id !== 'string'
  ) {
    throw new UpstreamError(502, 'supabase_session_malformed')
  }
  const expiresAt =
    typeof record.expires_at === 'number'
      ? record.expires_at * 1000
      : Date.now() + (typeof record.expires_in === 'number' ? record.expires_in : 3600) * 1000
  return {
    accessToken: record.access_token,
    refreshToken: record.refresh_token,
    expiresAt,
    user
  }
}

export function createSupabaseAuth(config: LoginConfig, fetchImpl: Fetch = fetch): AuthProvider {
  const auth = `${config.supabaseUrl}/auth/v1`
  const headers = (accessToken?: string): Record<string, string> => ({
    apikey: config.supabaseAnonKey,
    'content-type': 'application/json',
    ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {})
  })
  return {
    async sendEmailCode(email, redirectTo, codeChallenge) {
      const url = new URL(`${auth}/otp`)
      url.searchParams.set('redirect_to', redirectTo)
      await call(fetchImpl, url.toString(), {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          email,
          create_user: true,
          code_challenge: codeChallenge,
          code_challenge_method: 's256'
        })
      })
    },
    async verifyEmailCode(email, code) {
      return toSession(
        await call(fetchImpl, `${auth}/verify`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ type: 'email', email, token: code })
        })
      )
    },
    oauthAuthorizeUrl(provider, redirectTo, codeChallenge) {
      const url = new URL(`${auth}/authorize`)
      url.searchParams.set('provider', provider)
      url.searchParams.set('redirect_to', redirectTo)
      url.searchParams.set('code_challenge', codeChallenge)
      url.searchParams.set('code_challenge_method', 's256')
      return url.toString()
    },
    async exchangeOAuthCode(authCode, codeVerifier) {
      return toSession(
        await call(fetchImpl, `${auth}/token?grant_type=pkce`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ auth_code: authCode, code_verifier: codeVerifier })
        })
      )
    },
    async refresh(refreshToken) {
      return toSession(
        await call(fetchImpl, `${auth}/token?grant_type=refresh_token`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({ refresh_token: refreshToken })
        })
      )
    },
    async getUser(accessToken) {
      const user = (await call(fetchImpl, `${auth}/user`, {
        method: 'GET',
        headers: headers(accessToken)
      })) as SupabaseUser | null
      if (!user || typeof user.id !== 'string') {
        throw new UpstreamError(401, 'invalid_access_token')
      }
      return user
    },
    async updateDisplayName(accessToken, name) {
      await call(fetchImpl, `${auth}/user`, {
        method: 'PUT',
        headers: headers(accessToken),
        body: JSON.stringify({ data: { full_name: name } })
      })
    },
    async logout(accessToken) {
      await call(fetchImpl, `${auth}/logout?scope=local`, {
        method: 'POST',
        headers: headers(accessToken)
      })
    }
  }
}

type RequestRow = {
  id: string
  client_id: string
  redirect_uri: string
  state: string
  code_challenge: string
  nonce: string
  local_profile_id: string
  supabase_verifier: string | null
  expires_at: string
}

type CodeRow = {
  code_hash: string
  client_id: string
  redirect_uri: string
  code_challenge: string
  sealed_session: string
  expires_at: string
}

type SettingsRow = {
  revision: number
  settings: Record<string, unknown>
  updated_at_map: Record<string, number>
}

function fromRequestRow(row: RequestRow): PendingRequest {
  return {
    id: row.id,
    clientId: row.client_id,
    redirectUri: row.redirect_uri,
    state: row.state,
    codeChallenge: row.code_challenge,
    nonce: row.nonce,
    localProfileId: row.local_profile_id,
    ...(row.supabase_verifier ? { supabaseVerifier: row.supabase_verifier } : {}),
    expiresAt: Date.parse(row.expires_at)
  }
}

function fromCodeRow(row: CodeRow): IssuedCode {
  return {
    codeHash: row.code_hash,
    clientId: row.client_id,
    redirectUri: row.redirect_uri,
    codeChallenge: row.code_challenge,
    sealedSession: row.sealed_session,
    expiresAt: Date.parse(row.expires_at)
  }
}

function fromSettingsRow(row: SettingsRow): SettingsDocument {
  return {
    revision: row.revision,
    values: row.settings ?? {},
    updatedAt: row.updated_at_map ?? {}
  }
}

export function createSupabaseStore(config: LoginConfig, fetchImpl: Fetch = fetch): LoginStore {
  const rest = `${config.supabaseUrl}/rest/v1`
  const service: Record<string, string> = {
    apikey: config.supabaseServiceRoleKey,
    // New sb_secret_ keys are not JWTs and go in apikey only; legacy service_role keys need both.
    ...(isLegacyJwtKey(config.supabaseServiceRoleKey)
      ? { authorization: `Bearer ${config.supabaseServiceRoleKey}` }
      : {}),
    'content-type': 'application/json',
    prefer: 'return=representation'
  }
  const asUser = (accessToken: string) => ({
    apikey: config.supabaseAnonKey,
    authorization: `Bearer ${accessToken}`,
    'content-type': 'application/json'
  })
  const first = <T>(rows: unknown): T | null =>
    Array.isArray(rows) && rows.length > 0 ? (rows[0] as T) : null

  return {
    async createRequest(request) {
      await call(fetchImpl, `${rest}/octotek_auth_requests`, {
        method: 'POST',
        headers: service,
        body: JSON.stringify({
          id: request.id,
          client_id: request.clientId,
          redirect_uri: request.redirectUri,
          state: request.state,
          code_challenge: request.codeChallenge,
          nonce: request.nonce,
          local_profile_id: request.localProfileId,
          expires_at: new Date(request.expiresAt).toISOString()
        })
      })
    },
    async getRequest(id) {
      const row = first<RequestRow>(
        await call(fetchImpl, `${rest}/octotek_auth_requests?id=eq.${encodeURIComponent(id)}`, {
          method: 'GET',
          headers: service
        })
      )
      return row ? fromRequestRow(row) : null
    },
    async setRequestVerifier(id, verifier) {
      await call(fetchImpl, `${rest}/octotek_auth_requests?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: service,
        body: JSON.stringify({ supabase_verifier: verifier })
      })
    },
    async takeRequest(id) {
      const row = first<RequestRow>(
        await call(fetchImpl, `${rest}/octotek_auth_requests?id=eq.${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: service
        })
      )
      return row ? fromRequestRow(row) : null
    },
    async createCode(code) {
      await call(fetchImpl, `${rest}/octotek_auth_codes`, {
        method: 'POST',
        headers: service,
        body: JSON.stringify({
          code_hash: code.codeHash,
          client_id: code.clientId,
          redirect_uri: code.redirectUri,
          code_challenge: code.codeChallenge,
          sealed_session: code.sealedSession,
          expires_at: new Date(code.expiresAt).toISOString()
        })
      })
    },
    async takeCode(codeHash) {
      const row = first<CodeRow>(
        await call(
          fetchImpl,
          `${rest}/octotek_auth_codes?code_hash=eq.${encodeURIComponent(codeHash)}`,
          { method: 'DELETE', headers: service }
        )
      )
      return row ? fromCodeRow(row) : null
    },
    async getSettings(accessToken, userId) {
      const row = first<SettingsRow>(
        await call(
          fetchImpl,
          `${rest}/octotek_user_settings?user_id=eq.${encodeURIComponent(userId)}&select=revision,settings,updated_at_map`,
          { method: 'GET', headers: asUser(accessToken) }
        )
      )
      return row ? fromSettingsRow(row) : null
    },
    async saveSettings(accessToken, baseRevision, values, updatedAt): Promise<SaveSettingsResult> {
      const result = (await call(fetchImpl, `${rest}/rpc/octotek_save_settings`, {
        method: 'POST',
        headers: asUser(accessToken),
        body: JSON.stringify({
          base_revision: baseRevision,
          new_settings: values,
          new_updated_at_map: updatedAt
        })
      })) as { status: 'saved' | 'conflict' } & SettingsRow
      const document = fromSettingsRow(result)
      return result.status === 'saved'
        ? { status: 'saved', document }
        : { status: 'conflict', current: document }
    }
  }
}
