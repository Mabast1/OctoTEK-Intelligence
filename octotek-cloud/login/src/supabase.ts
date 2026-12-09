import type { LoginConfig } from './config'
import type { ArtifactStore, ArtifactSummary } from './artifacts'
import {
  UpstreamError,
  type AuthProvider,
  type IssuedCode,
  type LoginStore,
  type PendingRequest,
  type ColleagueRecord,
  type SaveColleagueResult,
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

export async function call(fetchImpl: Fetch, url: string, init: RequestInit): Promise<unknown> {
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

export function toSession(value: unknown): SupabaseSession {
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

type ColleagueRow = {
  sync_id: string
  updated_at_ms: number | string
  deleted: boolean
  hash: string | null
  data?: Record<string, unknown> | null
}

function fromColleagueRow(row: ColleagueRow): ColleagueRecord {
  return {
    syncId: row.sync_id,
    updatedAt: Number(row.updated_at_ms),
    deleted: row.deleted === true,
    hash: row.hash ?? '',
    data: row.data ?? null
  }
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
    },
    async listColleagues(accessToken, userId) {
      const rows = (await call(
        fetchImpl,
        `${rest}/octotek_user_colleagues?user_id=eq.${encodeURIComponent(userId)}&select=sync_id,updated_at_ms,deleted,hash`,
        { method: 'GET', headers: asUser(accessToken) }
      )) as ColleagueRow[] | null
      return (Array.isArray(rows) ? rows : []).map((row) => {
        const { data: _data, ...summary } = fromColleagueRow(row)
        return summary
      })
    },
    async getColleague(accessToken, userId, syncId) {
      const row = first<ColleagueRow>(
        await call(
          fetchImpl,
          `${rest}/octotek_user_colleagues?user_id=eq.${encodeURIComponent(userId)}&sync_id=eq.${encodeURIComponent(syncId)}&select=sync_id,updated_at_ms,deleted,hash,data`,
          { method: 'GET', headers: asUser(accessToken) }
        )
      )
      return row ? fromColleagueRow(row) : null
    },
    async saveColleague(accessToken, colleague): Promise<SaveColleagueResult> {
      const result = (await call(fetchImpl, `${rest}/rpc/octotek_save_colleague`, {
        method: 'POST',
        headers: asUser(accessToken),
        body: JSON.stringify({
          p_sync_id: colleague.syncId,
          p_updated_at_ms: colleague.updatedAt,
          p_deleted: colleague.deleted,
          p_hash: colleague.hash,
          p_data: colleague.deleted ? null : colleague.data
        })
      })) as { status: 'saved' | 'stale' } & ColleagueRow
      const record = fromColleagueRow(result)
      return result.status === 'saved'
        ? { status: 'saved', colleague: record }
        : { status: 'stale', current: record }
    }
  }
}

type ArtifactRow = {
  slug: string
  user_id: string
  title: string | null
  original_file_name: string | null
  source_content_type: 'text/html' | 'text/markdown'
  html?: string
  byte_size: number
  sealed_edit_token: string
  edit_token_hash: string
  idempotency_key: string | null
  created_at: string
  updated_at: string
  expires_at: string
}

const ARTIFACT_SUMMARY_COLUMNS =
  'slug,user_id,title,original_file_name,source_content_type,byte_size,sealed_edit_token,edit_token_hash,idempotency_key,created_at,updated_at,expires_at'

function fromArtifactRow(row: ArtifactRow): ArtifactSummary {
  return {
    slug: row.slug,
    userId: row.user_id,
    title: row.title,
    originalFileName: row.original_file_name,
    sourceContentType: row.source_content_type,
    byteSize: row.byte_size,
    sealedEditToken: row.sealed_edit_token,
    editTokenHash: row.edit_token_hash,
    idempotencyKey: row.idempotency_key,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
    expiresAt: Date.parse(row.expires_at)
  }
}

/** Artifacts live in octotek_artifacts; only the service role reads or writes it. */
export function createSupabaseArtifactStore(
  config: LoginConfig,
  fetchImpl: Fetch = fetch
): ArtifactStore {
  const table = `${config.supabaseUrl}/rest/v1/octotek_artifacts`
  const headers: Record<string, string> = {
    apikey: config.supabaseServiceRoleKey,
    ...(isLegacyJwtKey(config.supabaseServiceRoleKey)
      ? { authorization: `Bearer ${config.supabaseServiceRoleKey}` }
      : {}),
    'content-type': 'application/json',
    prefer: 'return=representation'
  }
  const rows = async (query: string, init: RequestInit = { method: 'GET' }) =>
    ((await call(fetchImpl, `${table}?${query}`, { ...init, headers })) as ArtifactRow[] | null) ??
    []
  const bySlug = (slug: string) => `slug=eq.${encodeURIComponent(slug)}`
  return {
    async insert(artifact) {
      try {
        await call(fetchImpl, table, {
          method: 'POST',
          headers: { ...headers, prefer: 'return=minimal' },
          body: JSON.stringify({
            slug: artifact.slug,
            user_id: artifact.userId,
            title: artifact.title,
            original_file_name: artifact.originalFileName,
            source_content_type: artifact.sourceContentType,
            html: artifact.html,
            byte_size: artifact.byteSize,
            sealed_edit_token: artifact.sealedEditToken,
            edit_token_hash: artifact.editTokenHash,
            idempotency_key: artifact.idempotencyKey,
            created_at: new Date(artifact.createdAt).toISOString(),
            updated_at: new Date(artifact.updatedAt).toISOString(),
            expires_at: new Date(artifact.expiresAt).toISOString()
          })
        })
        return 'inserted'
      } catch (error) {
        if (error instanceof UpstreamError && error.status === 409) {
          return 'duplicate'
        }
        throw error
      }
    },
    async findByIdempotencyKey(userId, key) {
      const [row] = await rows(
        `user_id=eq.${encodeURIComponent(userId)}&idempotency_key=eq.${encodeURIComponent(key)}&select=${ARTIFACT_SUMMARY_COLUMNS}`
      )
      return row ? fromArtifactRow(row) : null
    },
    async get(slug) {
      const [row] = await rows(`${bySlug(slug)}&select=${ARTIFACT_SUMMARY_COLUMNS},html`)
      return row ? { ...fromArtifactRow(row), html: row.html ?? '' } : null
    },
    async getSummary(slug) {
      const [row] = await rows(`${bySlug(slug)}&select=${ARTIFACT_SUMMARY_COLUMNS}`)
      return row ? fromArtifactRow(row) : null
    },
    async update(slug, fields) {
      const [row] = await rows(`${bySlug(slug)}&select=${ARTIFACT_SUMMARY_COLUMNS}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: fields.title,
          original_file_name: fields.originalFileName,
          source_content_type: fields.sourceContentType,
          html: fields.html,
          byte_size: fields.byteSize,
          updated_at: new Date(fields.updatedAt).toISOString(),
          expires_at: new Date(fields.expiresAt).toISOString()
        })
      })
      return row ? fromArtifactRow(row) : null
    },
    async remove(slug) {
      await call(fetchImpl, `${table}?${bySlug(slug)}`, {
        method: 'DELETE',
        headers: { ...headers, prefer: 'return=minimal' }
      })
    },
    async list(userId, offset, limit) {
      return (
        await rows(
          `user_id=eq.${encodeURIComponent(userId)}&select=${ARTIFACT_SUMMARY_COLUMNS}&order=updated_at.desc,slug.asc&offset=${offset}&limit=${limit}`
        )
      ).map(fromArtifactRow)
    }
  }
}
