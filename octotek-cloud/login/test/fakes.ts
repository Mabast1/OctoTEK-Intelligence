import type { LoginConfig } from '../src/config'
import {
  UpstreamError,
  type AuthProvider,
  type IssuedCode,
  type LoginStore,
  type PendingRequest,
  type SettingsDocument,
  type SupabaseSession,
  type SupabaseUser
} from '../src/types'

export const config: LoginConfig = {
  publicUrl: 'https://login.example.test',
  supabaseUrl: 'https://project.supabase.test',
  supabaseAnonKey: 'anon',
  supabaseServiceRoleKey: 'service',
  codeSecret: 'test-secret',
  clientId: 'octotek-desktop',
  oauthProviders: ['github']
}

export const user: SupabaseUser = {
  id: '11111111-2222-3333-4444-555555555555',
  email: 'person@example.test',
  user_metadata: { full_name: 'Test Person' }
}

export function fakeAuth(): AuthProvider & {
  sent: string[]
  links: string[]
  refreshCount: number
} {
  let generation = 0
  const issue = (): SupabaseSession => {
    generation += 1
    return {
      accessToken: `access-${generation}`,
      refreshToken: `refresh-${generation}`,
      expiresAt: 10_000_000 + generation,
      user
    }
  }
  const live = new Set<string>()
  const fake = {
    sent: [] as string[],
    links: [] as string[],
    refreshCount: 0,
    async sendEmailCode(email: string, redirectTo: string) {
      fake.sent.push(email)
      fake.links.push(redirectTo)
    },
    async verifyEmailCode(_email: string, code: string) {
      if (code !== '123456') throw new UpstreamError(403, 'otp_expired')
      const session = issue()
      live.add(session.accessToken)
      return session
    },
    oauthAuthorizeUrl(provider: string, redirectTo: string, challenge: string) {
      return `https://project.supabase.test/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectTo)}&code_challenge=${challenge}`
    },
    async exchangeOAuthCode(authCode: string) {
      if (authCode !== 'gh-code') throw new UpstreamError(400, 'bad_code')
      const session = issue()
      live.add(session.accessToken)
      return session
    },
    async refresh(refreshToken: string) {
      fake.refreshCount += 1
      if (!refreshToken.startsWith('refresh-'))
        throw new UpstreamError(400, 'refresh_token_not_found')
      const session = issue()
      live.add(session.accessToken)
      return session
    },
    async getUser(accessToken: string) {
      if (!live.has(accessToken)) throw new UpstreamError(401, 'bad_jwt')
      return user
    },
    async updateDisplayName() {},
    async logout(accessToken: string) {
      live.delete(accessToken)
    }
  }
  return fake
}

export function memoryStore(): LoginStore & { settings: Map<string, SettingsDocument> } {
  const requests = new Map<string, PendingRequest>()
  const codes = new Map<string, IssuedCode>()
  const settings = new Map<string, SettingsDocument>()
  return {
    settings,
    async createRequest(request) {
      requests.set(request.id, { ...request })
    },
    async getRequest(id) {
      return requests.get(id) ?? null
    },
    async setRequestVerifier(id, verifier) {
      const found = requests.get(id)
      if (found) found.supabaseVerifier = verifier
    },
    async takeRequest(id) {
      const found = requests.get(id) ?? null
      requests.delete(id)
      return found
    },
    async createCode(code) {
      codes.set(code.codeHash, code)
    },
    async takeCode(hash) {
      const found = codes.get(hash) ?? null
      codes.delete(hash)
      return found
    },
    async getSettings(_token, userId) {
      return settings.get(userId) ?? null
    },
    async saveSettings(_token, baseRevision, values, updatedAt) {
      const current = settings.get(user.id) ?? { revision: 0, values: {}, updatedAt: {} }
      if (current.revision !== baseRevision) return { status: 'conflict', current }
      const document = { revision: current.revision + 1, values, updatedAt }
      settings.set(user.id, document)
      return { status: 'saved', document }
    }
  }
}
