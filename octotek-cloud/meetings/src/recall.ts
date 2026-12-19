// The meeting-bot service (Recall.ai): sending a colleague's bot to a call, removing it, and
// checking that a webhook really came from it. Only this file knows its API shapes.
import type { MeetingPlatform } from './meeting-links'

export type BotRequest = {
  meetingUrl: string
  platform: MeetingPlatform
  /** Shown in the participant list, e.g. "Nova · Designer". */
  botName: string
  /** A 1280x720 JPEG (base64) of the colleague, its camera until the live tile is up. */
  still?: string
  /** When to join; absent joins now. */
  joinAt?: number
  /** The animated tile page shown as the bot's camera. */
  tileUrl: string
  /** Where live transcript and participant events go. */
  realtimeUrl: string
  /** Posted in the meeting chat on joining. */
  joinMessage: string
  /** Spoken language of the call (BCP 47 short code); English unless the colleague says otherwise. */
  language?: string
  /** This bot transcribes the call; a second colleague in the same call only appears. */
  transcribe: boolean
  metadata: Record<string, string>
}

export type RecallBot = { id: string }

export type RecallConfig = { apiKey: string; region: string; fetchImpl?: typeof fetch }

export class RecallError extends Error {
  constructor(
    readonly status: number,
    readonly body: string
  ) {
    super(`recall_${status}`)
  }

  /** Worth trying again later (no capacity, rate limit, their outage). */
  get retryable(): boolean {
    return this.status === 429 || this.status === 507 || this.status >= 500
  }
}

const MIN_SCHEDULE_LEAD_MS = 10 * 60_000

export class RecallClient {
  private readonly base: string
  private readonly fetchImpl: typeof fetch

  constructor(private readonly config: RecallConfig) {
    this.base = `https://${config.region}.recall.ai/api/v1`
    this.fetchImpl = config.fetchImpl ?? ((input, init) => fetch(input, init))
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await this.fetchImpl(`${this.base}${path}`, {
      method,
      headers: {
        authorization: `Token ${this.config.apiKey}`,
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' })
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    })
    const text = await response.text()
    if (!response.ok) {
      throw new RecallError(response.status, text.slice(0, 2000))
    }
    return (text ? JSON.parse(text) : {}) as T
  }

  /** The body Recall is sent; exported for the test that pins it. */
  static botBody(request: BotRequest, now: number): Record<string, unknown> {
    // A start closer than the scheduling lead is sent as an ad-hoc bot that joins at once.
    const scheduled = request.joinAt !== undefined && request.joinAt - now >= MIN_SCHEDULE_LEAD_MS
    return {
      meeting_url: request.meetingUrl,
      bot_name: request.botName.slice(0, 100),
      ...(scheduled ? { join_at: new Date(request.joinAt!).toISOString() } : {}),
      variant: { zoom: 'web_4_core', google_meet: 'web_4_core', microsoft_teams: 'web_4_core' },
      output_media: { camera: { kind: 'webpage', config: { url: request.tileUrl } } },
      ...(request.still
        ? {
            automatic_video_output: {
              in_call_recording: { kind: 'jpeg', b64_data: request.still },
              in_call_not_recording: { kind: 'jpeg', b64_data: request.still }
            }
          }
        : {}),
      recording_config: request.transcribe
        ? {
            transcript: {
              provider: {
                recallai_streaming: {
                  mode: 'prioritize_low_latency',
                  language_code: request.language ?? 'en'
                }
              },
              diarization: { use_separate_streams_when_available: true }
            },
            realtime_endpoints: [
              {
                type: 'webhook',
                url: request.realtimeUrl,
                events: [
                  'transcript.data',
                  'transcript.partial_data',
                  'participant_events.join',
                  'participant_events.leave',
                  'participant_events.speech_on',
                  'participant_events.speech_off',
                  'participant_events.chat_message'
                ]
              }
            ],
            // The transcript is what we keep; Recall's copy is deleted once the notes are written.
            retention: { type: 'timed', hours: 24 }
          }
        : {
            realtime_endpoints: [
              {
                type: 'webhook',
                url: request.realtimeUrl,
                events: ['participant_events.chat_message']
              }
            ],
            retention: { type: 'timed', hours: 1 }
          },
      chat: { on_bot_join: { send_to: 'everyone', message: request.joinMessage.slice(0, 4000) } },
      automatic_leave: {
        waiting_room_timeout: 600,
        noone_joined_timeout: 900,
        everyone_left_timeout: { timeout: 60 },
        in_call_not_recording_timeout: 600,
        recording_permission_denied_timeout: 60,
        silence_detection: { timeout: 900, activate_after: 1200 },
        bot_detection: { using_participant_events: { timeout: 600, activate_after: 1200 } }
      },
      metadata: request.metadata
    }
  }

  async createBot(request: BotRequest, now = Date.now()): Promise<RecallBot> {
    try {
      return await this.call<RecallBot>('POST', '/bot/', RecallClient.botBody(request, now))
    } catch (error) {
      // The still picture is a nicety: a bot is never lost over it.
      if (request.still && error instanceof RecallError && error.status === 400) {
        console.error('[meetings] still picture refused', error.message.slice(0, 300))
        const { still: _still, ...rest } = request
        return this.call<RecallBot>('POST', '/bot/', RecallClient.botBody(rest, now))
      }
      throw error
    }
  }

  /** Moves a scheduled bot to a new time (the invite moved). */
  rescheduleBot(botId: string, joinAt: number): Promise<RecallBot> {
    return this.call<RecallBot>('PATCH', `/bot/${encodeURIComponent(botId)}/`, {
      join_at: new Date(joinAt).toISOString()
    })
  }

  /** Cancels a bot that hasn't joined yet. */
  async deleteScheduledBot(botId: string): Promise<void> {
    await this.call('DELETE', `/bot/${encodeURIComponent(botId)}/`)
  }

  async leaveCall(botId: string): Promise<void> {
    await this.call('POST', `/bot/${encodeURIComponent(botId)}/leave_call/`)
  }

  async sendChat(botId: string, message: string): Promise<void> {
    await this.call('POST', `/bot/${encodeURIComponent(botId)}/send_chat_message/`, {
      message: message.slice(0, 4000)
    })
  }

  /** Starts sharing a webpage as the bot's screen; its camera tile keeps running. */
  async shareScreen(botId: string, url: string): Promise<void> {
    await this.call('POST', `/bot/${encodeURIComponent(botId)}/output_media/`, {
      screenshare: { kind: 'webpage', config: { url } }
    })
  }

  async stopScreen(botId: string): Promise<void> {
    await this.call('DELETE', `/bot/${encodeURIComponent(botId)}/output_media/`, {
      screenshare: true
    })
  }

  /** Deletes everything Recall kept for this bot (recording, transcript). */
  async deleteMedia(botId: string): Promise<void> {
    await this.call('POST', `/bot/${encodeURIComponent(botId)}/delete_media/`)
  }
}

function base64ToBytes(text: string): Uint8Array {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function bytesToBase64(bytes: ArrayBuffer): string {
  let binary = ''
  for (const byte of new Uint8Array(bytes)) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let index = 0; index < a.length; index++) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return diff === 0
}

const WEBHOOK_TOLERANCE_MS = 5 * 60_000

/**
 * True when a webhook was signed with the workspace secret (`whsec_…`): HMAC-SHA256 over
 * "id.timestamp.body", any of the space-separated `v1,<base64>` signatures, sent in the last five
 * minutes. Older accounts send the same scheme under svix-* headers.
 */
export async function verifyRecallWebhook(
  headers: Headers,
  body: string,
  secret: string,
  now = Date.now()
): Promise<boolean> {
  const id = headers.get('webhook-id') ?? headers.get('svix-id')
  const timestamp = headers.get('webhook-timestamp') ?? headers.get('svix-timestamp')
  const signatures = headers.get('webhook-signature') ?? headers.get('svix-signature')
  if (!id || !timestamp || !signatures || !secret.startsWith('whsec_')) {
    return false
  }
  const sentAt = Number(timestamp) * 1000
  if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > WEBHOOK_TOLERANCE_MS) {
    return false
  }
  const key = await crypto.subtle.importKey(
    'raw',
    base64ToBytes(secret.slice('whsec_'.length)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const expected = bytesToBase64(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${timestamp}.${body}`))
  )
  return signatures
    .split(' ')
    .map((entry) => entry.split(','))
    .some(
      ([version, signature]) =>
        version === 'v1' && !!signature && constantTimeEqual(signature, expected)
    )
}
