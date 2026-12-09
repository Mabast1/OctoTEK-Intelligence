import { createHmac, createVerify, generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { mintConnectorToken } from '../../login/src/connector-token'
import { relayJwks } from '../../login/src/relay-token'
import {
  base64UrlDecode,
  githubAppJwt,
  JwksCache,
  verifyEs256,
  verifyGitHubSignature
} from '../src/crypto'

const SECRET = 'test-code-secret-0123456789abcdef'
const ISSUER = 'https://login.example'

function jwksFetch(): typeof fetch {
  return async () => new Response(JSON.stringify(relayJwks(SECRET)))
}

describe('connector tokens from the login service', () => {
  const now = 1_800_000_000_000
  const minted = mintConnectorToken({
    codeSecret: SECRET,
    issuer: ISSUER,
    userId: 'user-1',
    machineId: 'machine-0123456789',
    now
  })
  const jwks = new JwksCache('https://login.example/jwks', jwksFetch(), () => now)

  it('verifies for the connector audience only', async () => {
    const claims = await verifyEs256(minted.connectorToken, jwks, {
      issuer: ISSUER,
      audience: 'orca-connector',
      nowMs: now
    })
    expect(claims?.sub).toBe('user-1')
    expect(claims?.mid).toBe('machine-0123456789')
    expect(
      await verifyEs256(minted.connectorToken, jwks, {
        issuer: ISSUER,
        audience: 'orca-connector-wake',
        nowMs: now
      })
    ).toBeNull()
    expect(
      await verifyEs256(minted.wakeToken.token, jwks, {
        issuer: ISSUER,
        audience: 'orca-connector-wake',
        nowMs: now
      })
    ).not.toBeNull()
  })

  it('refuses an expired, foreign or altered token', async () => {
    expect(
      await verifyEs256(minted.connectorToken, jwks, {
        issuer: ISSUER,
        audience: 'orca-connector',
        nowMs: now + 6 * 60_000
      })
    ).toBeNull()
    expect(
      await verifyEs256(minted.connectorToken, jwks, {
        issuer: 'https://other',
        audience: 'orca-connector',
        nowMs: now
      })
    ).toBeNull()
    const [header, , signature] = minted.connectorToken.split('.')
    const forged = Buffer.from(
      JSON.stringify({
        iss: ISSUER,
        aud: 'orca-connector',
        sub: 'user-2',
        mid: 'machine-0123456789',
        exp: now / 1000 + 60
      })
    ).toString('base64url')
    expect(
      await verifyEs256(`${header}.${forged}.${signature}`, jwks, {
        issuer: ISSUER,
        audience: 'orca-connector',
        nowMs: now
      })
    ).toBeNull()
  })
})

describe('GitHub', () => {
  it('checks the webhook signature over the exact body', async () => {
    const body = '{"action":"created"}'
    const good = `sha256=${createHmac('sha256', 'hook-secret').update(body).digest('hex')}`
    expect(await verifyGitHubSignature('hook-secret', body, good)).toBe(true)
    expect(await verifyGitHubSignature('hook-secret', `${body} `, good)).toBe(false)
    expect(await verifyGitHubSignature('other', body, good)).toBe(false)
    expect(await verifyGitHubSignature('hook-secret', body, null)).toBe(false)
  })

  it("signs the app JWT with GitHub's PKCS#1 key", async () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    const pem = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString()
    const jwt = await githubAppJwt('12345', pem, 1_800_000_000_000)
    const [header, payload, signature] = jwt.split('.')
    expect(JSON.parse(Buffer.from(payload!, 'base64url').toString()).iss).toBe('12345')
    const ok = createVerify('RSA-SHA256')
      .update(`${header}.${payload}`)
      .verify(publicKey, Buffer.from(base64UrlDecode(signature!)))
    expect(ok).toBe(true)
  })
})
