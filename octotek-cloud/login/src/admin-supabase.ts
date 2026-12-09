import type { LoginConfig } from './config'
import { call, isLegacyJwtKey, toSession } from './supabase'
import { UpstreamError, type SupabaseSession } from './types'

type Fetch = typeof fetch

export type StaffMember = { userId: string; email: string; role: string; addedAt: string }

export type DeviceReport = {
  userId: string
  deviceKey: string
  label?: string
  os?: string
  appVersion?: string
  channel?: string
  kind: 'seen' | 'relay' | 'connector'
}

export type AuditEntry = {
  staffUserId: string
  staffEmail: string
  action: string
  targetUserId?: string
  detail?: string
}

export type AuditRow = AuditEntry & { at: string }

/** Reads for the portal and writes for device check-ins and the audit log (secret key only). */
export interface AdminStore {
  staffByUserId(userId: string): Promise<StaffMember | null>
  staffByEmail(email: string): Promise<StaffMember | null>
  listStaff(): Promise<StaffMember[]>
  overview(): Promise<Record<string, unknown>>
  users(
    search: string,
    limit: number,
    offset: number
  ): Promise<{ total: number; users: Record<string, unknown>[] }>
  user(userId: string): Promise<Record<string, unknown> | null>
  audit(entry: AuditEntry): Promise<void>
  recentAudit(limit: number): Promise<AuditRow[]>
  recordDevice(report: DeviceReport): Promise<void>
}

export type MfaFactor = { id: string; type: string; status: string }

export type TotpEnrollment = { factorId: string; qrCode: string; secret: string }

/** Supabase Auth's two-step (TOTP) API, used with the person's own token. */
export interface MfaProvider {
  listFactors(accessToken: string): Promise<MfaFactor[]>
  enrollTotp(accessToken: string): Promise<TotpEnrollment>
  unenroll(accessToken: string, factorId: string): Promise<void>
  /** Challenges and verifies in one step; the new session is at the aal2 level. */
  verifyTotp(accessToken: string, factorId: string, code: string): Promise<SupabaseSession>
}

export function createSupabaseMfa(config: LoginConfig, fetchImpl: Fetch = fetch): MfaProvider {
  const auth = `${config.supabaseUrl}/auth/v1`
  const headers = (accessToken: string) => ({
    apikey: config.supabaseAnonKey,
    authorization: `Bearer ${accessToken}`,
    'content-type': 'application/json'
  })
  return {
    async listFactors(accessToken) {
      const user = (await call(fetchImpl, `${auth}/user`, {
        method: 'GET',
        headers: headers(accessToken)
      })) as { factors?: { id: string; factor_type: string; status: string }[] } | null
      return (user?.factors ?? []).map((f) => ({ id: f.id, type: f.factor_type, status: f.status }))
    },
    async enrollTotp(accessToken) {
      const body = (await call(fetchImpl, `${auth}/factors`, {
        method: 'POST',
        headers: headers(accessToken),
        body: JSON.stringify({
          factor_type: 'totp',
          issuer: 'OctoTEK Admin',
          friendly_name: `OctoTEK Admin ${new Date().toISOString().slice(0, 19)}`
        })
      })) as { id?: string; totp?: { qr_code?: string; secret?: string } } | null
      if (!body?.id || !body.totp?.qr_code || !body.totp.secret) {
        throw new UpstreamError(502, 'mfa_enroll_malformed')
      }
      return { factorId: body.id, qrCode: body.totp.qr_code, secret: body.totp.secret }
    },
    async unenroll(accessToken, factorId) {
      await call(fetchImpl, `${auth}/factors/${encodeURIComponent(factorId)}`, {
        method: 'DELETE',
        headers: headers(accessToken)
      })
    },
    async verifyTotp(accessToken, factorId, code) {
      const factor = encodeURIComponent(factorId)
      const challenge = (await call(fetchImpl, `${auth}/factors/${factor}/challenge`, {
        method: 'POST',
        headers: headers(accessToken),
        body: '{}'
      })) as { id?: string } | null
      if (!challenge?.id) {
        throw new UpstreamError(502, 'mfa_challenge_malformed')
      }
      return toSession(
        await call(fetchImpl, `${auth}/factors/${factor}/verify`, {
          method: 'POST',
          headers: headers(accessToken),
          body: JSON.stringify({ challenge_id: challenge.id, code })
        })
      )
    }
  }
}

type StaffRow = { user_id: string; email: string; role: string; added_at: string }
type AuditDbRow = {
  staff_user_id: string
  staff_email: string
  action: string
  target_user_id: string | null
  detail: string | null
  at: string
}

const fromStaff = (row: StaffRow): StaffMember => ({
  userId: row.user_id,
  email: row.email,
  role: row.role,
  addedAt: row.added_at
})

export function createSupabaseAdminStore(
  config: LoginConfig,
  fetchImpl: Fetch = fetch
): AdminStore {
  const rest = `${config.supabaseUrl}/rest/v1`
  const headers: Record<string, string> = {
    apikey: config.supabaseServiceRoleKey,
    ...(isLegacyJwtKey(config.supabaseServiceRoleKey)
      ? { authorization: `Bearer ${config.supabaseServiceRoleKey}` }
      : {}),
    'content-type': 'application/json'
  }
  const get = (path: string) => call(fetchImpl, `${rest}/${path}`, { method: 'GET', headers })
  const rpc = (name: string, args: Record<string, unknown>) =>
    call(fetchImpl, `${rest}/rpc/${name}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(args)
    })
  const staffWhere = async (filter: string) => {
    const rows = (await get(`octotek_staff?${filter}&select=user_id,email,role,added_at`)) as
      | StaffRow[]
      | null
    return rows?.[0] ? fromStaff(rows[0]) : null
  }
  return {
    staffByUserId: (userId) => staffWhere(`user_id=eq.${encodeURIComponent(userId)}`),
    // Supabase stores emails in lower case, and staff rows are copied from auth.users.
    staffByEmail: (email) => staffWhere(`email=eq.${encodeURIComponent(email.toLowerCase())}`),
    async listStaff() {
      const rows = (await get(
        'octotek_staff?select=user_id,email,role,added_at&order=added_at.asc'
      )) as StaffRow[] | null
      return (rows ?? []).map(fromStaff)
    },
    async overview() {
      return ((await rpc('octotek_admin_overview', {})) ?? {}) as Record<string, unknown>
    },
    async users(search, limit, offset) {
      const body = (await rpc('octotek_admin_users', {
        p_search: search || null,
        p_limit: limit,
        p_offset: offset
      })) as { total?: number; users?: Record<string, unknown>[] } | null
      return { total: body?.total ?? 0, users: body?.users ?? [] }
    },
    async user(userId) {
      return (await rpc('octotek_admin_user', { p_user_id: userId })) as Record<
        string,
        unknown
      > | null
    },
    async audit(entry) {
      await call(fetchImpl, `${rest}/octotek_admin_audit`, {
        method: 'POST',
        headers: { ...headers, prefer: 'return=minimal' },
        body: JSON.stringify({
          staff_user_id: entry.staffUserId,
          staff_email: entry.staffEmail,
          action: entry.action,
          target_user_id: entry.targetUserId ?? null,
          detail: entry.detail?.slice(0, 500) ?? null
        })
      })
    },
    async recentAudit(limit) {
      const rows = (await get(
        `octotek_admin_audit?select=staff_user_id,staff_email,action,target_user_id,detail,at&order=at.desc&limit=${limit}`
      )) as AuditDbRow[] | null
      return (rows ?? []).map((row) => ({
        staffUserId: row.staff_user_id,
        staffEmail: row.staff_email,
        action: row.action,
        ...(row.target_user_id ? { targetUserId: row.target_user_id } : {}),
        ...(row.detail ? { detail: row.detail } : {}),
        at: row.at
      }))
    },
    async recordDevice(report) {
      await rpc('octotek_record_device', {
        p_user_id: report.userId,
        p_device_key: report.deviceKey,
        p_label: report.label ?? null,
        p_os: report.os ?? null,
        p_app_version: report.appVersion ?? null,
        p_channel: report.channel ?? null,
        p_kind: report.kind
      })
    }
  }
}
