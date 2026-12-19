// Short signed tokens for the URLs Recall's browser opens: the tile page (and its live socket)
// and the real-time webhook. HMAC-SHA256 with the TILE_SECRET; nothing secret inside.

export type TileClaims = { a: string; m: string; b: string; e: number }
export type RealtimeClaims = { a: string; m: string; k: 'rt'; e: number }
/** The Stage page a bot shares as its screen. */
export type StageClaims = { a: string; m: string; b: string; k: 'stage'; e: number }
/** A browser the owner connected with the Pintella™ demo extension; d names it so it can be removed. */
export type BrowserClaims = { a: string; k: 'browser'; d: string; e: number }

const encoder = new TextEncoder()

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

export async function signToken(
  secret: string,
  claims: TileClaims | RealtimeClaims | StageClaims | BrowserClaims
): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(claims)))
  const signature = new Uint8Array(
    await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(body))
  )
  return `${body}.${toBase64Url(signature)}`
}

export async function readToken<T extends { e: number }>(
  secret: string,
  token: string,
  now = Date.now()
): Promise<T | null> {
  const [body, signature] = token.split('.')
  if (!body || !signature || !/^[\w-]+$/.test(body) || !/^[\w-]+$/.test(signature)) {
    return null
  }
  try {
    const ok = await crypto.subtle.verify(
      'HMAC',
      await hmacKey(secret),
      fromBase64Url(signature),
      encoder.encode(body)
    )
    if (!ok) {
      return null
    }
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as T
    return typeof claims.e === 'number' && claims.e > now ? claims : null
  } catch {
    return null
  }
}
