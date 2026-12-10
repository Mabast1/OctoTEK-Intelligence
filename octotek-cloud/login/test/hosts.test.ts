import { createHash, randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { readLoginConfig } from '../src/config'
import { createHandler } from '../src/handler'
import type { MfaProvider, AdminStore } from '../src/admin-supabase'
import { config, fakeAuth, memoryArtifacts, memoryStore } from './fakes'

const OLD = 'https://octotek-login.mabast-cea.workers.dev'
const NEW = 'https://login.octotek.io'
const ADMIN = 'https://admin.octotek.io'

const env = {
  SUPABASE_URL: 'https://p.supabase.test',
  SUPABASE_PUBLISHABLE_KEY: 'anon',
  SUPABASE_SECRET_KEY: 'secret',
  OCTOTEK_CODE_SECRET: 'code'
}

const adminDeps = {
  mfa: {} as MfaProvider,
  store: {
    async staffByEmail() {
      return null
    },
    async recordDevice() {}
  } as unknown as AdminStore
}

function setup(overrides: Partial<typeof config> = {}) {
  const auth = fakeAuth()
  const handle = createHandler({
    config: { ...config, publicUrl: '', ...overrides },
    auth,
    store: memoryStore(),
    artifacts: memoryArtifacts(),
    admin: adminDeps,
    now: () => 1_000_000
  })
  return { auth, handle }
}

describe('service addresses', () => {
  it('keeps the token issuer the relay and connector were set up with', () => {
    expect(readLoginConfig(env).tokenIssuer).toBe(OLD)
    expect(readLoginConfig({ ...env, OCTOTEK_TOKEN_ISSUER: `${NEW}/` }).tokenIssuer).toBe(NEW)
    expect(readLoginConfig(env).adminUrl).toBe('')
  })

  it('mints the same issuer whichever address the app asked', async () => {
    const { auth, handle } = setup({ tokenIssuer: OLD })
    const { accessToken } = await auth.refresh('refresh-1')
    const hostKey = randomBytes(32)
    const relayHostId = createHash('sha256').update(hostKey).digest('base64url').slice(0, 16)
    for (const base of [OLD, NEW]) {
      const relay = await handle(
        new Request(`${base}/v1/desktop/auth/relay-token`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ relayHostId, hostPublicKeyB64: hostKey.toString('base64') })
        })
      )
      const { relayToken } = (await relay.json()) as { relayToken: string }
      expect(JSON.parse(Buffer.from(relayToken.split('.')[1], 'base64url').toString()).iss).toBe(OLD)
      const connector = await handle(
        new Request(`${base}/v1/desktop/auth/connector-token`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ machineId: 'm'.repeat(32) })
        })
      )
      expect(connector.status).toBe(200)
      const text = JSON.stringify(await connector.json())
      const token = /"([\w-]+\.[\w-]+\.[\w-]+)"/.exec(text)![1]
      expect(JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).iss).toBe(OLD)
    }
  })

  it('gives the staff portal its own address and moves old /admin links there', async () => {
    const { handle } = setup({ adminUrl: ADMIN })
    const root = await handle(new Request(`${ADMIN}/`))
    expect(root.status).toBe(302)
    expect(root.headers.get('location')).toBe('/admin')

    const portal = await handle(new Request(`${ADMIN}/admin`))
    expect(portal.status).toBe(200)
    expect(await portal.text()).toContain('form')

    const notPortal = await handle(new Request(`${ADMIN}/v1/desktop/auth/authorize`))
    expect(notPortal.status).toBe(404)
    expect((await handle(new Request(`${ADMIN}/v1/health`))).status).toBe(200)

    for (const base of [OLD, NEW]) {
      const moved = await handle(new Request(`${base}/admin/users?q=x`))
      expect(moved.status).toBe(302)
      expect(moved.headers.get('location')).toBe(`${ADMIN}/admin/users?q=x`)
      expect((await handle(new Request(`${base}/v1/health`))).status).toBe(200)
    }
  })

  it('keeps the portal at /admin on every address when it has no own address', async () => {
    const { handle } = setup()
    expect((await handle(new Request(`${NEW}/admin`))).status).toBe(200)
  })
})
