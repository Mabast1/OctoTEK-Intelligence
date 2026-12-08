import { describe, expect, it } from 'vitest'
import { createSupabaseAuth, createSupabaseStore } from '../src/supabase'
import { UpstreamError } from '../src/types'
import { config } from './fakes'

function recorder(responses: Array<{ status?: number; body: unknown }>) {
  const calls: Array<{ url: string; init: RequestInit }> = []
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    const next = responses.shift() ?? { body: null }
    return new Response(next.body === null ? '' : JSON.stringify(next.body), {
      status: next.status ?? 200
    })
  }) as unknown as typeof fetch
  return { calls, fetchImpl }
}

describe('Supabase auth client', () => {
  it('verifies an email code and maps the session', async () => {
    const { calls, fetchImpl } = recorder([
      {
        body: {
          access_token: 'a',
          refresh_token: 'r',
          expires_at: 100,
          user: { id: 'u', email: 'e@x.test' }
        }
      }
    ])
    const session = await createSupabaseAuth(config, fetchImpl).verifyEmailCode(
      'e@x.test',
      '123456'
    )
    expect(calls[0].url).toBe('https://project.supabase.test/auth/v1/verify')
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      type: 'email',
      email: 'e@x.test',
      token: '123456'
    })
    expect(session).toEqual({
      accessToken: 'a',
      refreshToken: 'r',
      expiresAt: 100_000,
      user: { id: 'u', email: 'e@x.test' }
    })
  })

  it('surfaces Supabase errors with their status', async () => {
    const { fetchImpl } = recorder([
      { status: 400, body: { error_code: 'refresh_token_not_found' } }
    ])
    await expect(createSupabaseAuth(config, fetchImpl).refresh('x')).rejects.toMatchObject(
      new UpstreamError(400, 'refresh_token_not_found')
    )
  })
})

describe('Supabase store', () => {
  it('redeems a code with one delete-returning call', async () => {
    const { calls, fetchImpl } = recorder([
      {
        body: [
          {
            code_hash: 'h',
            client_id: 'octotek-desktop',
            redirect_uri: 'http://127.0.0.1:1/auth/callback',
            code_challenge: 'c',
            sealed_session: 's',
            expires_at: '2030-01-01T00:00:00Z'
          }
        ]
      }
    ])
    const code = await createSupabaseStore(config, fetchImpl).takeCode('h')
    expect(calls[0].init.method).toBe('DELETE')
    expect(calls[0].url).toContain('octotek_auth_codes?code_hash=eq.h')
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe('Bearer service')
    expect(code?.expiresAt).toBe(Date.parse('2030-01-01T00:00:00Z'))
  })

  it('saves settings as the user, not the service role', async () => {
    const { calls, fetchImpl } = recorder([
      {
        body: {
          status: 'saved',
          revision: 2,
          settings: { theme: 'dark' },
          updated_at_map: { theme: 1 }
        }
      }
    ])
    const result = await createSupabaseStore(config, fetchImpl).saveSettings(
      'user-jwt',
      1,
      { theme: 'dark' },
      { theme: 1 }
    )
    expect(calls[0].url).toBe('https://project.supabase.test/rest/v1/rpc/octotek_save_settings')
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe('Bearer user-jwt')
    expect(result).toEqual({
      status: 'saved',
      document: { revision: 2, values: { theme: 'dark' }, updatedAt: { theme: 1 } }
    })
  })
})

describe('new Supabase API keys', () => {
  it('sends an sb_secret_ key only in the apikey header', async () => {
    const { calls, fetchImpl } = recorder([{ body: [] }])
    await createSupabaseStore(
      { ...config, supabaseServiceRoleKey: 'sb_secret_abc' },
      fetchImpl
    ).takeCode('h')
    const headers = calls[0].init.headers as Record<string, string>
    expect(headers.apikey).toBe('sb_secret_abc')
    expect(headers.authorization).toBeUndefined()
  })
})
