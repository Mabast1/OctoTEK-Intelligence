// Small WebCrypto helpers: base64url, the login service's ES256 tokens, GitHub's RS256 app JWT and
// its webhook signature.

const encoder = new TextEncoder()

export function base64UrlEncode(bytes: Uint8Array | ArrayBuffer): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let binary = ''
  for (const byte of view) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function base64UrlDecode(text: string): Uint8Array {
  const padded =
    text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

/** 32 random bytes, base64url: 43 characters, the contract's one-time code shape. */
export function randomCode(): string {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(32)))
}

export function randomId(bytes = 16): string {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(bytes)))
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return diff === 0
}

/** GitHub's X-Hub-Signature-256: sha256=<hex HMAC of the raw body>. */
export async function verifyGitHubSignature(
  secret: string,
  body: string,
  header: string | null
): Promise<boolean> {
  if (!header?.startsWith('sha256=')) {
    return false
  }
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(body))
  const hex = [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return timingSafeEqual(`sha256=${hex}`, header)
}

export type JwtClaims = Record<string, unknown> & {
  iss?: string
  aud?: string | string[]
  sub?: string
  exp?: number
}

type Jwk = JsonWebKey & { kid?: string }

/** Reads a JWKS, keeping it for a few minutes; a kid it doesn't know refetches once. */
export class JwksCache {
  private keys = new Map<string, CryptoKey>()
  private fetchedAt = 0

  constructor(
    private readonly url: string,
    private readonly fetchImpl: typeof fetch = (input, init) => fetch(input, init),
    private readonly now: () => number = Date.now
  ) {}

  async key(kid: string): Promise<CryptoKey | null> {
    const fresh = this.now() - this.fetchedAt < 5 * 60_000
    if (!this.keys.has(kid) || !fresh) {
      await this.refresh()
    }
    return this.keys.get(kid) ?? null
  }

  private async refresh(): Promise<void> {
    const response = await this.fetchImpl(this.url, { headers: { accept: 'application/json' } })
    if (!response.ok) {
      throw new Error(`jwks_${response.status}`)
    }
    const body = (await response.json()) as { keys?: Jwk[] }
    const keys = new Map<string, CryptoKey>()
    for (const jwk of body.keys ?? []) {
      if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.kid) {
        continue
      }
      const { kid, ...material } = jwk
      keys.set(
        kid,
        await crypto.subtle.importKey(
          'jwk',
          { kty: 'EC', crv: 'P-256', x: material.x, y: material.y },
          { name: 'ECDSA', namedCurve: 'P-256' },
          false,
          ['verify']
        )
      )
    }
    this.keys = keys
    this.fetchedAt = this.now()
  }
}

/** An ES256 token from the login service, checked for issuer, audience and expiry; null if not good. */
export async function verifyEs256(
  token: string,
  jwks: Pick<JwksCache, 'key'>,
  expected: { issuer: string; audience: string; nowMs: number }
): Promise<JwtClaims | null> {
  const parts = token.split('.')
  if (parts.length !== 3) {
    return null
  }
  try {
    const header = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[0]!))) as {
      alg?: string
      kid?: string
    }
    if (header.alg !== 'ES256' || !header.kid) {
      return null
    }
    const key = await jwks.key(header.kid)
    if (!key) {
      return null
    }
    const ok = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      base64UrlDecode(parts[2]!),
      encoder.encode(`${parts[0]}.${parts[1]}`)
    )
    if (!ok) {
      return null
    }
    const claims = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[1]!))) as JwtClaims
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud]
    if (
      claims.iss !== expected.issuer ||
      !audiences.includes(expected.audience) ||
      typeof claims.exp !== 'number' ||
      claims.exp * 1000 <= expected.nowMs ||
      typeof claims.sub !== 'string'
    ) {
      return null
    }
    return claims
  } catch {
    return null
  }
}

// GitHub hands out PKCS#1 keys ("BEGIN RSA PRIVATE KEY"); WebCrypto reads PKCS#8, so wrap it.
function pkcs1ToPkcs8(pkcs1: Uint8Array): Uint8Array {
  const rsaOid = [
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00
  ]
  const length = (n: number): number[] =>
    n < 0x80
      ? [n]
      : n < 0x100
        ? [0x81, n]
        : n < 0x10000
          ? [0x82, n >> 8, n & 0xff]
          : [0x83, n >> 16, (n >> 8) & 0xff, n & 0xff]
  const octet = [0x04, ...length(pkcs1.length)]
  const inner = [0x02, 0x01, 0x00, ...rsaOid, ...octet]
  const total = inner.length + pkcs1.length
  const out = new Uint8Array([0x30, ...length(total), ...inner, ...pkcs1])
  return out
}

function pemBody(pem: string): Uint8Array {
  const base64 = pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\\n/g, '')
    .replace(/\s+/g, '')
  return base64UrlDecode(base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''))
}

const rsaKeys = new Map<string, Promise<CryptoKey>>()

function rsaKey(pem: string): Promise<CryptoKey> {
  let key = rsaKeys.get(pem)
  if (!key) {
    const der = pem.includes('BEGIN RSA PRIVATE KEY') ? pkcs1ToPkcs8(pemBody(pem)) : pemBody(pem)
    key = crypto.subtle.importKey(
      'pkcs8',
      der,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    )
    rsaKeys.set(pem, key)
  }
  return key
}

/** The GitHub App's own JWT (RS256, 9 minutes), for its installation tokens. */
export async function githubAppJwt(
  appId: string,
  privateKeyPem: string,
  nowMs: number
): Promise<string> {
  const now = Math.floor(nowMs / 1000)
  const encode = (value: unknown) => base64UrlEncode(encoder.encode(JSON.stringify(value)))
  const input = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iat: now - 60, exp: now + 540, iss: appId })}`
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    await rsaKey(privateKeyPem),
    encoder.encode(input)
  )
  return `${input}.${base64UrlEncode(signature)}`
}
