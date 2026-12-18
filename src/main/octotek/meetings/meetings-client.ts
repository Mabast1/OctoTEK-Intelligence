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

  private async request(
    method: string,
    path: string,
    body: unknown,
    accept: string
  ): Promise<Response> {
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
          accept,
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
    return response
  }

  async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await this.request(method, path, body, 'application/json')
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

  /** Spoken audio from the service, as base64 MP3. */
  async audio(path: string): Promise<string> {
    const response = await this.request('GET', path, undefined, 'audio/mpeg')
    if (!response.ok) {
      throw new MeetingsRequestError(response.status, 'failed')
    }
    return Buffer.from(await response.arrayBuffer()).toString('base64')
  }

  liveUrl(token: string): string {
    return `${this.base.replace(/^http/, 'ws')}/v1/meetings/live?token=${encodeURIComponent(token)}`
  }
}
