// Connector tokens: 5-minute ES256 JWTs the desktop shows the OctoTEK connector
// (octotek-cloud/connector), with a wake-socket token beside each. Signed with the relay's key.
import { createHash } from 'node:crypto'
import { p256 } from '@noble/curves/nist.js'
import { base64Url } from './crypto'
import { relaySigningKey } from './relay-token'

export const CONNECTOR_JWT_AUDIENCE = 'orca-connector'
export const CONNECTOR_WAKE_JWT_AUDIENCE = 'orca-connector-wake'
export const CONNECTOR_TOKEN_TTL_MS = 5 * 60_000
export const CONNECTOR_WAKE_TOKEN_TTL_MS = 30 * 60_000
const MACHINE_ID = /^[A-Za-z0-9_-]{16,64}$/

export function isConnectorMachineId(value: string): boolean {
  return MACHINE_ID.test(value)
}

function sign(codeSecret: string, payload: Record<string, unknown>): string {
  const key = relaySigningKey(codeSecret)
  const encode = (value: unknown) => base64Url(Buffer.from(JSON.stringify(value)))
  const input = `${encode({ alg: 'ES256', typ: 'JWT', kid: key.jwk.kid })}.${encode(payload)}`
  const digest = createHash('sha256').update(input).digest()
  const signature = p256.sign(digest, key.privateKey, { prehash: false, format: 'compact' })
  return `${input}.${base64Url(Buffer.from(signature))}`
}

export function mintConnectorToken(input: {
  codeSecret: string
  issuer: string
  userId: string
  machineId: string
  now: number
}): { connectorToken: string; expiresAt: number; wakeToken: { token: string; expiresAt: number } } {
  const iat = Math.floor(input.now / 1000)
  const expiresAt = input.now + CONNECTOR_TOKEN_TTL_MS
  const wakeExpiresAt = input.now + CONNECTOR_WAKE_TOKEN_TTL_MS
  const common = { iss: input.issuer, sub: input.userId, mid: input.machineId, iat }
  return {
    connectorToken: sign(input.codeSecret, {
      ...common,
      aud: CONNECTOR_JWT_AUDIENCE,
      exp: Math.floor(expiresAt / 1000)
    }),
    expiresAt,
    wakeToken: {
      token: sign(input.codeSecret, {
        ...common,
        aud: CONNECTOR_WAKE_JWT_AUDIENCE,
        purpose: 'connector-wake',
        exp: Math.floor(wakeExpiresAt / 1000)
      }),
      expiresAt: wakeExpiresAt
    }
  }
}
