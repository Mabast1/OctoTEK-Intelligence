import { describe, expect, it } from 'vitest'
import { createHash, randomBytes } from 'node:crypto'
import { createHandler, isLoopbackRedirect } from '../src/handler'
import { config, fakeAuth, memoryStore, user } from './fakes'

const BASE = 'https://login.example.test'

function pkce() {
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  return { verifier, challenge }
}

function setup() {
  const auth = fakeAuth()
  const store = memoryStore()
  const handle = createHandler({ config, auth, store, now: () => 1_000_000 })
  return { auth, store, handle }
}

function authorizeUrl(challenge: string, overrides: Record<string, string> = {}) {
  const url = new URL(`${BASE}/v1/desktop/auth/authorize`)
  const params = {
    client_id: 'octotek-desktop',
    response_type: 'code',
    redirect_uri: 'http://127.0.0.1:53111/auth/callback',
    scope: 'openid profile email offline_access',
    nonce: 'nonce-1',
    state: 'state-1',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    local_profile_id: 'profile-1',
    ...overrides
  }
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url.toString()
}

function form(path: string, fields: Record<string, string>) {
  return new Request(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString()
  })
}

function post(path: string, body: unknown, token?: string, method = 'POST') {
  return new Request(`${BASE}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  })
}

async function requestIdFrom(response: Response): Promise<string> {
  const page = await response.text()
  const match = /name="request" value="([^"]+)"/.exec(page)
  if (!match) throw new Error('no request id in page')
  return match[1]
}

async function signInWithEmail(handle: (r: Request) => Promise<Response>) {
  const { verifier, challenge } = pkce()
  const page = await handle(new Request(authorizeUrl(challenge)))
  expect(page.status).toBe(200)
  const id = await requestIdFrom(page)
  const codePage = await handle(
    form('/v1/desktop/auth/email', { request: id, email: 'Person@Example.test' })
  )
  expect(codePage.status).toBe(200)
  const done = await handle(
    form('/v1/desktop/auth/verify', { request: id, email: 'person@example.test', code: '123 456' })
  )
  expect(done.status).toBe(302)
  const back = new URL(done.headers.get('location')!)
  return { back, verifier }
}

describe('desktop sign-in', () => {
  it('signs in with an email code and exchanges the one-time code', async () => {
    const { handle, auth } = setup()
    const { back, verifier } = await signInWithEmail(handle)
    expect(auth.sent).toEqual(['person@example.test'])
    expect(back.origin + back.pathname).toBe('http://127.0.0.1:53111/auth/callback')
    expect(back.searchParams.get('state')).toBe('state-1')
    const code = back.searchParams.get('code')!

    const exchange = await handle(
      post('/v1/desktop/auth/session', {
        code,
        codeVerifier: verifier,
        redirectUri: 'http://127.0.0.1:53111/auth/callback',
        state: 'state-1',
        nonce: 'nonce-1',
        localProfileId: 'profile-1'
      })
    )
    expect(exchange.status).toBe(200)
    const session = (await exchange.json()) as Record<string, any>
    expect(session.accessToken).toBe('access-1')
    expect(session.refreshToken).toBe('refresh-1')
    expect(session.cloud).toMatchObject({
      userId: user.id,
      cloudProfileId: user.id,
      email: 'person@example.test',
      displayName: 'Test Person',
      activeOrgId: user.id
    })
    expect(session.capabilities.flags['octotek.settingsSync']).toBe(true)

    // Codes are single use.
    const replay = await handle(
      post('/v1/desktop/auth/session', {
        code,
        codeVerifier: verifier,
        redirectUri: 'http://127.0.0.1:53111/auth/callback'
      })
    )
    expect(replay.status).toBe(400)
  })

  it('refuses a code redeemed with the wrong verifier', async () => {
    const { handle } = setup()
    const { back } = await signInWithEmail(handle)
    const response = await handle(
      post('/v1/desktop/auth/session', {
        code: back.searchParams.get('code'),
        codeVerifier: pkce().verifier,
        redirectUri: 'http://127.0.0.1:53111/auth/callback'
      })
    )
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'invalid_grant' })
  })

  it('never redirects to a non-loopback address', async () => {
    const { handle } = setup()
    const response = await handle(
      new Request(
        authorizeUrl(pkce().challenge, { redirect_uri: 'https://evil.test/auth/callback' })
      )
    )
    expect(response.status).toBe(400)
    expect(response.headers.get('location')).toBeNull()
    expect(isLoopbackRedirect('http://127.0.0.1:1234/auth/callback')).toBe(true)
    expect(isLoopbackRedirect('http://127.0.0.1/auth/callback')).toBe(false)
    expect(isLoopbackRedirect('http://127.0.0.1:1234/auth/callback?x=1')).toBe(false)
  })

  it('rejects an unknown client id', async () => {
    const { handle } = setup()
    const response = await handle(
      new Request(authorizeUrl(pkce().challenge, { client_id: 'orca-desktop' }))
    )
    expect(response.status).toBe(400)
  })

  it('shows the code page again for a wrong code', async () => {
    const { handle } = setup()
    const id = await requestIdFrom(await handle(new Request(authorizeUrl(pkce().challenge))))
    const response = await handle(
      form('/v1/desktop/auth/verify', { request: id, email: 'person@example.test', code: '000000' })
    )
    expect(response.status).toBe(400)
    expect(await response.text()).toContain('did not work')
  })

  it('signs in with the link in the email (Supabase default template)', async () => {
    const { handle, auth } = setup()
    const { verifier, challenge } = pkce()
    const id = await requestIdFrom(await handle(new Request(authorizeUrl(challenge))))
    await handle(form('/v1/desktop/auth/email', { request: id, email: 'person@example.test' }))
    const link = new URL(auth.links[0])
    expect(link.origin + link.pathname).toBe(`${config.publicUrl}/v1/desktop/auth/oauth-callback`)
    link.searchParams.set('code', 'gh-code')
    const done = await handle(new Request(link.toString()))
    const back = new URL(done.headers.get('location')!)
    expect(back.searchParams.get('state')).toBe('state-1')
    const exchange = await handle(
      post('/v1/desktop/auth/session', {
        code: back.searchParams.get('code'),
        codeVerifier: verifier,
        redirectUri: 'http://127.0.0.1:53111/auth/callback'
      })
    )
    expect(exchange.status).toBe(200)
  })

  it('signs in with GitHub through Supabase PKCE', async () => {
    const { handle } = setup()
    const id = await requestIdFrom(await handle(new Request(authorizeUrl(pkce().challenge))))
    const start = await handle(
      new Request(`${BASE}/v1/desktop/auth/oauth?request=${id}&provider=github`)
    )
    expect(start.status).toBe(302)
    expect(start.headers.get('location')).toContain('provider=github')
    const done = await handle(
      new Request(`${BASE}/v1/desktop/auth/oauth-callback?request=${id}&code=gh-code`)
    )
    expect(done.status).toBe(302)
    expect(new URL(done.headers.get('location')!).searchParams.get('code')).toBeTruthy()
  })

  it('sends access_denied back to the app on cancel', async () => {
    const { handle } = setup()
    const id = await requestIdFrom(await handle(new Request(authorizeUrl(pkce().challenge))))
    const response = await handle(new Request(`${BASE}/v1/desktop/auth/cancel?request=${id}`))
    const back = new URL(response.headers.get('location')!)
    expect(back.searchParams.get('error')).toBe('access_denied')
    expect(back.searchParams.get('state')).toBe('state-1')
  })

  it('answers a dead refresh token with the exact error the app signs out on', async () => {
    const { handle } = setup()
    const response = await handle(post('/v1/desktop/auth/refresh', { refreshToken: 'nope' }))
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: 'invalid_refresh_token' })
  })

  it('refreshes, reports capabilities and logs out', async () => {
    const { handle } = setup()
    const refreshed = await handle(post('/v1/desktop/auth/refresh', { refreshToken: 'refresh-0' }))
    expect(refreshed.status).toBe(200)
    const { accessToken } = (await refreshed.json()) as { accessToken: string }
    const caps = await handle(post('/v1/desktop/auth/capabilities', {}, accessToken))
    expect(caps.status).toBe(200)
    expect(((await caps.json()) as any).organizations).toEqual([
      { orgId: user.id, name: 'Personal', role: 'owner' }
    ])
    expect((await handle(post('/v1/desktop/auth/capabilities', {}, 'bogus'))).status).toBe(401)
    expect((await handle(post('/v1/desktop/auth/logout', {}, accessToken))).status).toBe(200)
    expect((await handle(post('/v1/desktop/auth/capabilities', {}, accessToken))).status).toBe(401)
  })

  it('reports relay and connectors as not available yet', async () => {
    const { handle } = setup()
    expect((await handle(post('/v1/desktop/auth/relay-token', {}))).status).toBe(501)
  })

  it('routes paths passed through the Vercel rewrite', async () => {
    const { handle } = setup()
    const response = await handle(new Request(`${BASE}/api/router?__path=/v1/health`))
    expect(await response.json()).toEqual({ ok: true })
  })
})

describe('settings sync', () => {
  async function token(handle: (r: Request) => Promise<Response>) {
    const refreshed = await handle(post('/v1/desktop/auth/refresh', { refreshToken: 'refresh-0' }))
    return ((await refreshed.json()) as { accessToken: string }).accessToken
  }

  it('starts empty, saves, and refuses a stale revision', async () => {
    const { handle } = setup()
    const access = await token(handle)
    const empty = await handle(
      new Request(`${BASE}/v1/octotek/settings`, { headers: { authorization: `Bearer ${access}` } })
    )
    expect(await empty.json()).toEqual({ revision: 0, values: {}, updatedAt: {} })

    const saved = await handle(
      post(
        '/v1/octotek/settings',
        { baseRevision: 0, values: { theme: 'dark' }, updatedAt: { theme: 5 } },
        access,
        'PUT'
      )
    )
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({
      revision: 1,
      values: { theme: 'dark' },
      updatedAt: { theme: 5 }
    })

    const stale = await handle(
      post(
        '/v1/octotek/settings',
        { baseRevision: 0, values: { theme: 'light' }, updatedAt: { theme: 6 } },
        access,
        'PUT'
      )
    )
    expect(stale.status).toBe(409)
    expect(((await stale.json()) as any).current.revision).toBe(1)
  })

  it('needs a signed-in user and well-formed uploads', async () => {
    const { handle } = setup()
    expect((await handle(new Request(`${BASE}/v1/octotek/settings`))).status).toBe(401)
    const access = await token(handle)
    const bad = await handle(
      post('/v1/octotek/settings', { baseRevision: -1, values: {}, updatedAt: {} }, access, 'PUT')
    )
    expect(bad.status).toBe(400)
  })
})
