// Calls to the Pintella™ meetings service (octotek-cloud/meetings) as the signed-in account.

export const DEFAULT_MEETINGS_URL = 'https://meet.pintella.ai'
const TIMEOUT_MS = 20_000

export type MeetingsFetch = (url: string, init: RequestInit) => Promise<Response>

export class MeetingsRequestError extends Error {
  constructor(
    readonly status: number | null,
    readonly code: string
  ) {
    super(code)
  }
}

export function meetingsServiceUrl(): string {
  const override = process.env.PINTELLA_MEETINGS_URL?.trim()
  return (override || DEFAULT_MEETINGS_URL).replace(/\/+$/, '')
}

export class MeetingsClient {
  constructor(
    private readonly base: string,
    private readonly fetchImpl: MeetingsFetch,
    private readonly token: () => Promise<string | null>
  ) {}

  async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = await this.token()
    if (!token) {
      throw new MeetingsRequestError(401, 'signed_out')
    }
    let response: Response
    try {
      response = await this.fetchImpl(`${this.base}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/json',
          ...(body === undefined
            ? {}
            : { 'content-type': body instanceof Uint8Array ? 'image/png' : 'application/json' })
        },
        ...(body === undefined
          ? {}
          : { body: body instanceof Uint8Array ? Uint8Array.from(body) : JSON.stringify(body) }),
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS)
      })
    } catch {
      throw new MeetingsRequestError(null, 'offline')
    }
    const text = await response.text().catch(() => '')
    let parsed: unknown = undefined
    try {
      parsed = text ? JSON.parse(text) : undefined
    } catch {
      parsed = undefined
    }
    if (!response.ok) {
      const code =
        typeof parsed === 'object' && parsed !== null && 'error' in parsed
          ? parsed.error
          : undefined
      throw new MeetingsRequestError(response.status, typeof code === 'string' ? code : 'failed')
    }
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: our own service's typed JSON contract
    return parsed as T
  }

  liveUrl(token: string): string {
    return `${this.base.replace(/^http/, 'ws')}/v1/meetings/live?token=${encodeURIComponent(token)}`
  }
}
