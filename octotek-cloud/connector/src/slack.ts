import { PRODUCT_NAME, PRODUCT_PLAIN_NAME } from './product-name'
// Slack's Web API as the connector uses it: config tokens make each colleague's own Slack app from a
// manifest, its bot token posts and reads, and its signing secret checks the events Slack sends.

const SLACK_API = 'https://slack.com/api'
// Slack's limit for a bot user's display name and an app's name.
const MAX_NAME = 35
// Slack refuses markdown_text past this many characters.
export const SLACK_MARKDOWN_MAX = 12_000
// Slack's own five-minute window for a signed request.
const SIGNATURE_WINDOW_S = 5 * 60

export class SlackError extends Error {
  constructor(
    readonly method: string,
    readonly code: string,
    readonly detail?: unknown
  ) {
    super(`${method}: ${code}`)
  }
}

export type SlackFetch = (input: string, init: RequestInit) => Promise<Response>

/** One Web API call: form-encoded, token as bearer when given. Throws SlackError when ok is false. */
export async function slackCall<T = Record<string, unknown>>(
  method: string,
  args: Record<string, string | number | boolean | undefined>,
  token?: string,
  fetcher: SlackFetch = fetch
): Promise<T> {
  const form = new URLSearchParams()
  for (const [key, value] of Object.entries(args)) {
    if (value !== undefined) {
      form.set(key, String(value))
    }
  }
  const response = await fetcher(`${SLACK_API}/${method}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    body: form.toString()
  })
  if (response.status === 429) {
    throw new SlackError(method, 'ratelimited')
  }
  const body = (await response.json().catch(() => ({ ok: false, error: 'bad_response' }))) as {
    ok?: boolean
    error?: string
    errors?: unknown
  }
  if (!body.ok) {
    throw new SlackError(method, body.error ?? 'unknown_error', body.errors)
  }
  return body as T
}

/** A workspace's configuration token pair, rotated by tooling.tokens.rotate. */
export type SlackGrant = {
  teamId: string
  /** The Slack user whose token it is: the only one who may install the apps it makes. */
  userId: string
  accessToken: string
  refreshToken: string
  /** Seconds since epoch, when the access token stops working. */
  expiresAt: number
  savedAt: number
}

export async function rotateGrant(refreshToken: string, fetcher?: SlackFetch): Promise<SlackGrant> {
  const rotated = await slackCall<{
    token: string
    refresh_token: string
    team_id: string
    user_id: string
    exp: number
  }>('tooling.tokens.rotate', { refresh_token: refreshToken }, undefined, fetcher)
  return {
    teamId: rotated.team_id,
    userId: rotated.user_id,
    accessToken: rotated.token,
    refreshToken: rotated.refresh_token,
    expiresAt: rotated.exp,
    savedAt: Date.now()
  }
}

/** True once the grant's access token is within five minutes of expiring. */
export function grantIsStale(grant: SlackGrant, nowMs = Date.now()): boolean {
  return grant.expiresAt * 1000 - 5 * 60_000 <= nowMs
}

export const SLACK_BOT_SCOPES = [
  'app_mentions:read',
  'channels:history',
  'channels:read',
  'chat:write',
  'groups:history',
  'groups:read',
  'im:history',
  'im:read',
  'im:write',
  'mpim:history',
  'mpim:read',
  'reactions:read',
  'reactions:write',
  'users:read'
] as const

export const SLACK_BOT_EVENTS = [
  'app_mention',
  'message.channels',
  'message.groups',
  'message.im',
  'message.mpim'
] as const

/** A colleague's app. With eventsUrl, its events are on; without it, Slack has nothing to check yet. */
export function slackManifest(input: {
  name: string
  oauthRedirectUrl: string
  eventsUrl?: string
}): Record<string, unknown> {
  const name = cleanName(input.name)
  return {
    _metadata: { major_version: 1, minor_version: 1 },
    display_information: {
      name,
      description: `A ${PRODUCT_NAME} colleague. Mention it or message it to ask for help.`,
      background_color: '#2A2530'
    },
    features: {
      app_home: {
        home_tab_enabled: false,
        messages_tab_enabled: true,
        messages_tab_read_only_enabled: false
      },
      bot_user: { display_name: name, always_online: true }
    },
    oauth_config: {
      redirect_urls: [input.oauthRedirectUrl],
      scopes: { bot: [...SLACK_BOT_SCOPES] }
    },
    settings: {
      ...(input.eventsUrl
        ? {
            event_subscriptions: { request_url: input.eventsUrl, bot_events: [...SLACK_BOT_EVENTS] }
          }
        : {}),
      org_deploy_enabled: false,
      socket_mode_enabled: false,
      token_rotation_enabled: false
    }
  }
}

function cleanName(name: string): string {
  const cleaned =
    name.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || `${PRODUCT_PLAIN_NAME} colleague`
  return cleaned.slice(0, MAX_NAME)
}

/** Checks X-Slack-Signature over `v0:<timestamp>:<body>` with the app's signing secret. */
export async function verifySlackSignature(
  signingSecret: string,
  body: string,
  timestamp: string | null,
  signature: string | null,
  nowMs = Date.now()
): Promise<boolean> {
  if (!timestamp || !signature?.startsWith('v0=')) {
    return false
  }
  const seconds = Number(timestamp)
  if (!Number.isFinite(seconds) || Math.abs(nowMs / 1000 - seconds) > SIGNATURE_WINDOW_S) {
    return false
  }
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(signingSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const mac = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`v0:${timestamp}:${body}`))
  )
  const expected = `v0=${[...mac].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
  if (expected.length !== signature.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i)
  }
  return diff === 0
}

/** Slack's own mrkdwn from Markdown, for posts too long for markdown_text. */
export function toMrkdwn(markdown: string): string {
  return markdown
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<$2|$1>')
    .replace(/^#{1,6}\s+(.+)$/gm, '*$1*')
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/~~(.+?)~~/g, '~$1~')
}

/** Slack's message text with mentions of `botUserId` taken out, trimmed. */
export function withoutMention(text: string, botUserId: string): string {
  return text.replaceAll(`<@${botUserId}>`, '').replace(/\s+/g, ' ').trim()
}

/** Readable text from Slack's escaped message text: user and channel mentions kept as names Slack gave. */
export function plainSlackText(text: string): string {
  return text
    .replace(/<([@#!][^|>]+)\|([^>]+)>/g, (_match, _id: string, label: string) => label)
    .replace(/<(https?:\/\/[^|>]+)\|([^>]+)>/g, '$2 ($1)')
    .replace(/<(https?:\/\/[^>]+)>/g, '$1')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
}

/** Splits text over Slack's markdown limit into posts, on paragraph breaks where it can. */
export function splitForSlack(text: string, max = SLACK_MARKDOWN_MAX): string[] {
  const parts: string[] = []
  let rest = text
  while (rest.length > max) {
    let cut = rest.lastIndexOf('\n\n', max)
    if (cut < max / 2) {
      cut = rest.lastIndexOf('\n', max)
    }
    if (cut < max / 2) {
      cut = max
    }
    parts.push(rest.slice(0, cut))
    rest = rest.slice(cut).replace(/^\n+/, '')
  }
  if (rest.trim()) {
    parts.push(rest)
  }
  return parts
}
