// Colleague webhooks: each hook is an address (connector.octotek.io/hooks/<id>) that starts one
// colleague automation when called. Jira Automation, Sentry, Stripe or anything that can send an HTTP
// request calls it; the call waits here until the colleague's computer fetches and starts it.
// Speaks webhook-routes.ts and webhook-messages.ts of the contract; state lives in the account's storage.
import {
  CONNECTOR_LIMITS,
  REDACTED_WEBHOOK_KEY,
  WEBHOOK_ADAPTERS,
  WEBHOOK_CALL_ID_PATTERN,
  WEBHOOK_ENVELOPE_LIMITS,
  WEBHOOK_HOOK_ID_PATTERN,
  WEBHOOK_KEY_PREFIX,
  WEBHOOK_RUN_CAPS,
  WebhookCallStartRequestSchema,
  WebhookMintRequestSchema,
  WebhookRotateRequestSchema,
  WebhookSampleRequestSchema,
  WebhookSecretRequestSchema,
  WebhookStateRequestSchema,
  helloShowsHookRuleGone,
  matchesWebhookCall,
  redactWebhookKeys,
  webhookActorId,
  webhookCallSubject,
  webhookRuleId,
  type ConnectorHelloRequest,
  type ConnectorWebhookTrigger,
  type WebhookAdapterId,
  type WebhookCallRow,
  type WebhookCallState,
  type WebhookEnvelope,
  type WebhookEnvelopeBody,
  type WebhookView
} from '@orca-cloud/connector-contract'
import { base64UrlEncode } from './crypto'
import type { Kv } from './kv'

export type HttpAnswer = { status: number; body?: unknown }

/** What hooks need from the account: its machines' hellos and their delivery queues. */
export type HookAccount = {
  machineRules(mid: string): Promise<{ bots: string[]; rules: ConnectorWebhookTrigger[]; features: string[] } | undefined>
  enqueueTrigger(mid: string, delivery: HookDelivery): Promise<void>
}

export type HookDelivery = {
  callId: string
  hookId: string
  automationId: string
  botId: string
  epoch: number
  sample?: true
  subject?: string
  occurredAt: number
  expiresAt: number
}

export type HookRecord = {
  hookId: string
  automationId: string
  botId: string
  /** The machine that made it; hooks never move host. */
  mid: string
  state: WebhookView['state']
  epoch: number
  keyGeneration: number
  key: string
  previousKey?: string
  previousKeyExpiresAt: number | null
  adapter: WebhookAdapterId | null
  secret?: string
  operationId: string
  createdAt: number
  lastCall: WebhookView['lastCall']
}

type CallRecord = {
  callId: string
  hookId: string
  receivedAt: number
  state: WebhookCallState
  epoch: number
  sample?: true
  runId?: string
  reason?: string
  envelope?: WebhookEnvelope
}

type MinuteCounts = { refused: number; over_budget: number; duplicate: number }

export type IncomingCall = {
  /** The key as written after the hook id in the path, if any. */
  pathKey?: string
  headers: Record<string, string>
  contentType: string | null
  bodyText: string
}

const PREVIOUS_KEY_MS = 24 * 60 * 60_000
const KEEP_CALLS_MS = 7 * 24 * 60 * 60_000
const KEEP_CALL_ROWS = 100
const DUPLICATE_WINDOW_MS = 24 * 60 * 60_000
const HOUR_MS = 60 * 60_000
const ACCOUNT_HOOK_CAP = 100
const HOST_HOOK_CAP = 50
const MINTS_PER_HOUR = 30
// One storage value holds at most 128 KiB; a larger body is kept cut, after filters read all of it.
const STORED_BODY_CHARS = 96 * 1024
// Calls still waiting for their run: what a pause, delete or stop-now rotation cancels.
const PENDING: ReadonlySet<WebhookCallState> = new Set(['queued', 'delivered', 'waiting_capacity'])
const SETTLED: ReadonlySet<WebhookCallState> = new Set([
  'cancelled',
  'refused',
  'missed',
  'unavailable',
  'completed',
  'failed',
  'unverifiable',
  'ignored',
  'paused'
])
// Headers a stored call never keeps: credentials, signatures, cookies and what proxies add.
const DROPPED_HEADER =
  /^(authorization|proxy-authorization|cookie|set-cookie|x-hub-signature.*|linear-signature|sentry-hook-signature|stripe-signature|x-pagerduty-signature|webhook-signature|x-forwarded-.*|x-real-ip|cf-.*|true-client-ip|forwarded|via)$/
// Headers a sender names a delivery by, for dropping a repeat.
const DELIVERY_ID_HEADERS = [
  'webhook-id',
  'x-github-delivery',
  'linear-delivery',
  'request-id',
  'idempotency-key',
  'x-request-id'
]

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

function alphanumeric(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  // 62 into 256 leaves a small bias, harmless for ids that only need to be unguessable enough.
  return [...bytes].map((byte) => ALPHANUMERIC[byte % ALPHANUMERIC.length]).join('')
}

export const newHookId = () => `wh_${alphanumeric(16)}`
export const newCallId = () => `call_${alphanumeric(20)}`
export const newHookKey = () =>
  `${WEBHOOK_KEY_PREFIX}${base64UrlEncode(crypto.getRandomValues(new Uint8Array(32)))}`

const pad = (n: number) => String(n).padStart(15, '0')

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

async function hmac(key: Uint8Array, text: string): Promise<Uint8Array> {
  const imported = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  return new Uint8Array(await crypto.subtle.sign('HMAC', imported, new TextEncoder().encode(text)))
}

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const utf8 = (text: string) => new TextEncoder().encode(text)

function fromBase64(text: string): Uint8Array | null {
  try {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

/** Whether the call carries a good signature for the hook's sender; true when the hook has none. */
export async function verifyAdapterSignature(
  adapter: WebhookAdapterId | null,
  secret: string | undefined,
  headers: Record<string, string>,
  body: string
): Promise<boolean> {
  if (!adapter) {
    return true
  }
  if (!secret) {
    return false
  }
  switch (adapter) {
    case 'standard': {
      const id = headers['webhook-id']
      const timestamp = headers['webhook-timestamp']
      const key = fromBase64(secret.replace(/^whsec_/, ''))
      if (!id || !timestamp || !key) {
        return false
      }
      const expected = base64(await hmac(key, `${id}.${timestamp}.${body}`))
      return (headers['webhook-signature'] ?? '')
        .split(' ')
        .some((entry) => timingSafeEqual(entry.replace(/^v1,/, ''), expected))
    }
    case 'github':
      return timingSafeEqual(
        headers['x-hub-signature-256'] ?? '',
        `sha256=${hex(await hmac(utf8(secret), body))}`
      )
    case 'linear':
      return timingSafeEqual(headers['linear-signature'] ?? '', hex(await hmac(utf8(secret), body)))
    case 'sentry':
      return timingSafeEqual(
        headers['sentry-hook-signature'] ?? '',
        hex(await hmac(utf8(secret), body))
      )
    case 'stripe': {
      const parts = (headers['stripe-signature'] ?? '').split(',').map((part) => part.split('='))
      const t = parts.find(([name]) => name === 't')?.[1]
      if (!t) {
        return false
      }
      const expected = hex(await hmac(utf8(secret), `${t}.${body}`))
      return parts.some(([name, value]) => name === 'v1' && timingSafeEqual(value ?? '', expected))
    }
    case 'pagerduty': {
      const expected = `v1=${hex(await hmac(utf8(secret), body))}`
      return (headers['x-pagerduty-signature'] ?? '')
        .split(',')
        .some((entry) => timingSafeEqual(entry.trim(), expected))
    }
  }
}

/** The body as filters and the stored copy read it, the hook's key already scrubbed out. */
export function readCallBody(contentType: string | null, text: string): WebhookEnvelopeBody {
  const scrubbed = redactWebhookKeys(text)
  const type = contentType?.split(';')[0]?.trim().toLowerCase() ?? ''
  if (type === 'application/json' || type.endsWith('+json')) {
    try {
      return { kind: 'json', value: JSON.parse(scrubbed) }
    } catch {
      return { kind: 'text', value: scrubbed }
    }
  }
  if (type === 'application/x-www-form-urlencoded') {
    const value: Record<string, string | string[]> = {}
    for (const [name, entry] of new URLSearchParams(scrubbed)) {
      const earlier = value[name]
      value[name] = earlier === undefined ? entry : [...[earlier].flat(), entry]
    }
    return { kind: 'form', value }
  }
  return { kind: 'text', value: scrubbed }
}

function keptHeaders(headers: Record<string, string>): Record<string, string> {
  const kept: Record<string, string> = {}
  for (const [name, value] of Object.entries(headers)) {
    const lower = name.toLowerCase()
    if (!DROPPED_HEADER.test(lower)) {
      kept[lower] = redactWebhookKeys(value).slice(0, WEBHOOK_ENVELOPE_LIMITS.maxHeaderValueLength)
    }
  }
  return kept
}

/** The envelope as stored: the body cut to fit one storage value when it must be. */
function storedEnvelope(envelope: WebhookEnvelope): WebhookEnvelope {
  const text = JSON.stringify(envelope.body.value)
  if (text.length <= STORED_BODY_CHARS) {
    return envelope
  }
  return { ...envelope, body: { kind: 'text', value: text.slice(0, STORED_BODY_CHARS) }, truncated: true }
}

export class Hooks {
  constructor(
    private readonly kv: Kv,
    private readonly deps: {
      account: HookAccount
      publicUrl: string
      now?: () => number
    }
  ) {}

  private now(): number {
    return this.deps.now?.() ?? Date.now()
  }

  hook(hookId: string): Promise<HookRecord | undefined> {
    return this.kv.get<HookRecord>(`wh:${hookId}`)
  }

  private async hooks(): Promise<HookRecord[]> {
    return [...(await this.kv.list<HookRecord>({ prefix: 'wh:' })).values()]
  }

  private async callIds(hookId: string): Promise<{ key: string; callId: string }[]> {
    const rows = await this.kv.list<string>({ prefix: `whlog:${hookId}:` })
    return [...rows.entries()].map(([key, callId]) => ({ key, callId })).reverse()
  }

  private async pendingCalls(hookId: string): Promise<CallRecord[]> {
    const calls: CallRecord[] = []
    for (const { callId } of await this.callIds(hookId)) {
      const call = await this.kv.get<CallRecord>(`whcall:${callId}`)
      if (call && PENDING.has(call.state)) {
        calls.push(call)
      }
    }
    return calls
  }

  async view(hook: HookRecord): Promise<WebhookView> {
    const now = this.now()
    return {
      hookId: hook.hookId,
      automationId: hook.automationId,
      botId: hook.botId,
      state: hook.state,
      epoch: hook.epoch,
      hostGen: 1,
      keyGeneration: hook.keyGeneration,
      url: `${this.deps.publicUrl}/hooks/${hook.hookId}`,
      adapter: hook.adapter,
      previousKeyExpiresAt:
        hook.previousKey && hook.previousKeyExpiresAt && hook.previousKeyExpiresAt > now
          ? hook.previousKeyExpiresAt
          : null,
      lastCall: hook.lastCall,
      pendingCalls: (await this.pendingCalls(hook.hookId)).length
    }
  }

  // ---- The machine's routes -------------------------------------------------------------------

  /** One of /v1/connector/webhooks… or /v1/connector/webhook-calls…; null for any other path. */
  async route(
    mid: string,
    method: string,
    path: string,
    query: URLSearchParams,
    body: unknown
  ): Promise<HttpAnswer | null> {
    if (path === '/v1/connector/webhooks') {
      if (method === 'POST') {
        return this.mint(mid, body)
      }
      if (method === 'GET') {
        const botId = query.get('botId')
        const hooks = (await this.hooks()).filter((hook) => !botId || hook.botId === botId)
        return { status: 200, body: { hooks: await Promise.all(hooks.map((hook) => this.view(hook))) } }
      }
      return null
    }
    const call = /^\/v1\/connector\/webhook-calls\/([^/]+)\/(envelope|start)$/.exec(path)
    if (call) {
      const callId = decodeURIComponent(call[1]!)
      if (call[2] === 'envelope' && method === 'GET') {
        return this.envelope(callId)
      }
      if (call[2] === 'start' && method === 'POST') {
        return this.start(callId, body)
      }
      return null
    }
    const match =
      /^\/v1\/connector\/webhooks\/([^/]+)(?:\/(state|reveal|rotate|secret|sample|calls))?$/.exec(path)
    if (!match) {
      return null
    }
    const hook = await this.hook(decodeURIComponent(match[1]!))
    if (!hook) {
      return { status: 404, body: { error: 'webhook_not_found' } }
    }
    switch (`${method} ${match[2] ?? ''}`) {
      case 'GET ':
        return { status: 200, body: await this.view(hook) }
      case 'DELETE ':
        await this.remove(hook)
        return { status: 204 }
      case 'PUT state':
        return this.setState(hook, body)
      case 'POST reveal':
        return { status: 200, body: { key: hook.key } }
      case 'POST rotate':
        return this.rotate(hook, body)
      case 'PUT secret':
        return this.setSecret(hook, body)
      case 'POST sample':
        return this.sample(hook, body)
      case 'GET calls':
        return { status: 200, body: { calls: await this.calls(hook.hookId) } }
    }
    return null
  }

  private async mint(mid: string, raw: unknown): Promise<HttpAnswer> {
    const parsed = WebhookMintRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const { operationId, automationId, botId } = parsed.data
    const earlier = await this.kv.get<string>(`whop:${operationId}`)
    const again = earlier ? await this.hook(earlier) : undefined
    if (again) {
      return { status: 200, body: await this.view(again) }
    }
    const machine = await this.deps.account.machineRules(mid)
    if (!machine?.bots.includes(botId)) {
      return { status: 409, body: { error: 'bot_not_on_host' } }
    }
    const hooks = await this.hooks()
    if (hooks.some((hook) => hook.automationId === automationId)) {
      return { status: 409, body: { error: 'automation_has_webhook' } }
    }
    if (hooks.length >= ACCOUNT_HOOK_CAP) {
      return { status: 409, body: { error: 'account_webhook_cap' } }
    }
    if (hooks.filter((hook) => hook.mid === mid).length >= HOST_HOOK_CAP) {
      return { status: 409, body: { error: 'host_webhook_cap' } }
    }
    const now = this.now()
    if (hooks.filter((hook) => now - hook.createdAt < HOUR_MS).length >= MINTS_PER_HOUR) {
      return { status: 429, body: { error: 'webhook_mint_rate' } }
    }
    const hook: HookRecord = {
      hookId: newHookId(),
      automationId,
      botId,
      mid,
      state: 'pending',
      epoch: 0,
      keyGeneration: 1,
      key: newHookKey(),
      previousKeyExpiresAt: null,
      adapter: null,
      operationId,
      createdAt: now,
      lastCall: null
    }
    await this.kv.put(`wh:${hook.hookId}`, hook)
    await this.kv.put(`whop:${operationId}`, hook.hookId)
    return { status: 200, body: await this.view(hook) }
  }

  /** Cancels the hook's waiting calls and drops their bodies, so the host forgets them. */
  private async cancelPending(hookId: string): Promise<number> {
    const pending = await this.pendingCalls(hookId)
    for (const call of pending) {
      call.state = 'cancelled'
      delete call.envelope
      await this.kv.put(`whcall:${call.callId}`, call)
    }
    return pending.length
  }

  private async remove(hook: HookRecord): Promise<void> {
    await this.cancelPending(hook.hookId)
    for (const { key, callId } of await this.callIds(hook.hookId)) {
      await this.kv.delete(key)
      await this.kv.delete(`whcall:${callId}`)
    }
    await this.kv.delete(`wh:${hook.hookId}`)
    await this.kv.delete(`whop:${hook.operationId}`)
    const tombstones = (await this.kv.get<string[]>(`whtomb:${hook.mid}`)) ?? []
    await this.kv.put(`whtomb:${hook.mid}`, [...tombstones, hook.hookId].slice(-200))
  }

  private async setState(hook: HookRecord, raw: unknown): Promise<HttpAnswer> {
    const parsed = WebhookStateRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    if (parsed.data.state === 'paused' && hook.state !== 'paused') {
      hook.epoch += 1
      await this.cancelPending(hook.hookId)
    }
    hook.state = parsed.data.state
    await this.kv.put(`wh:${hook.hookId}`, hook)
    return { status: 200, body: await this.view(hook) }
  }

  private async rotate(hook: HookRecord, raw: unknown): Promise<HttpAnswer> {
    const parsed = WebhookRotateRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const done = await this.kv.get<number>(`whrot:${parsed.data.operationId}`)
    if (done !== undefined) {
      return { status: 200, body: { cancelledCalls: done } }
    }
    let cancelledCalls = 0
    if (parsed.data.stopNow) {
      delete hook.previousKey
      hook.previousKeyExpiresAt = null
      hook.epoch += 1
      cancelledCalls = await this.cancelPending(hook.hookId)
    } else {
      hook.previousKey = hook.key
      hook.previousKeyExpiresAt = this.now() + PREVIOUS_KEY_MS
    }
    hook.key = newHookKey()
    hook.keyGeneration += 1
    await this.kv.put(`wh:${hook.hookId}`, hook)
    await this.kv.put(`whrot:${parsed.data.operationId}`, cancelledCalls)
    return { status: 200, body: { cancelledCalls } }
  }

  private async setSecret(hook: HookRecord, raw: unknown): Promise<HttpAnswer> {
    const parsed = WebhookSecretRequestSchema.safeParse(raw)
    if (!parsed.success || Boolean(parsed.data.secret) === Boolean(parsed.data.generate)) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const generated = parsed.data.generate
      ? parsed.data.adapter === 'standard'
        ? `whsec_${base64(crypto.getRandomValues(new Uint8Array(32)))}`
        : hex(crypto.getRandomValues(new Uint8Array(32)))
      : undefined
    hook.adapter = parsed.data.adapter
    hook.secret = generated ?? parsed.data.secret
    await this.kv.put(`wh:${hook.hookId}`, hook)
    return { status: 200, body: generated ? { secret: generated } : {} }
  }

  private async sample(hook: HookRecord, raw: unknown): Promise<HttpAnswer> {
    const parsed = WebhookSampleRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const earlier = await this.kv.get<string>(`whsample:${parsed.data.operationId}`)
    if (earlier) {
      return { status: 200, body: { callId: earlier } }
    }
    const machine = await this.deps.account.machineRules(hook.mid)
    const rule = machine?.rules.find((entry) => entry.id === webhookRuleId(hook.hookId))
    const now = this.now()
    const envelope: WebhookEnvelope = {
      receivedAt: now,
      contentType: 'application/json',
      headers: { 'content-type': 'application/json', 'user-agent': 'OctoTEK sample call' },
      body: {
        kind: 'json',
        value: { sample: true, message: 'A sample call from OctoTEK, sent from the webhook card.' }
      },
      truncated: false
    }
    const call: CallRecord = { callId: newCallId(), hookId: hook.hookId, receivedAt: now, state: 'queued', epoch: hook.epoch, sample: true, envelope }
    await this.record(hook, call, true)
    await this.deliver(hook, call, rule)
    await this.kv.put(`whsample:${parsed.data.operationId}`, call.callId)
    return { status: 200, body: { callId: call.callId } }
  }

  private async calls(hookId: string): Promise<WebhookCallRow[]> {
    const now = this.now()
    const rows: WebhookCallRow[] = []
    for (const [index, { key, callId }] of (await this.callIds(hookId)).entries()) {
      const call = await this.kv.get<CallRecord>(`whcall:${callId}`)
      if (!call || index >= KEEP_CALL_ROWS || now - call.receivedAt > KEEP_CALLS_MS) {
        await this.kv.delete(key)
        await this.kv.delete(`whcall:${callId}`)
        continue
      }
      rows.push({
        kind: 'call',
        callId,
        receivedAt: call.receivedAt,
        state: call.state,
        ...(call.sample ? { sample: true as const } : {}),
        ...(call.runId ? { runId: call.runId } : {}),
        ...(call.reason ? { reason: call.reason } : {})
      })
    }
    for (const [key, counts] of await this.kv.list<MinuteCounts>({ prefix: `whmin:${hookId}:` })) {
      const minute = Number(key.split(':').pop())
      if (now - minute > KEEP_CALLS_MS) {
        await this.kv.delete(key)
        continue
      }
      for (const kind of ['refused', 'over_budget', 'duplicate'] as const) {
        if (counts[kind] > 0) {
          rows.push({ kind, minute, count: counts[kind] })
        }
      }
    }
    const at = (row: WebhookCallRow) => (row.kind === 'call' ? row.receivedAt : row.minute)
    return rows.sort((a, b) => at(b) - at(a))
  }

  private async envelope(callId: string): Promise<HttpAnswer> {
    if (!WEBHOOK_CALL_ID_PATTERN.test(callId)) {
      return { status: 404, body: { error: 'not_found' } }
    }
    const call = await this.kv.get<CallRecord>(`whcall:${callId}`)
    if (!call) {
      return { status: 404, body: { error: 'not_found' } }
    }
    if (!call.envelope || call.state === 'cancelled') {
      return { status: 410, body: { error: 'settled' } }
    }
    if (call.state === 'queued') {
      call.state = 'delivered'
      await this.kv.put(`whcall:${callId}`, call)
    }
    return { status: 200, body: call.envelope }
  }

  private async start(callId: string, raw: unknown): Promise<HttpAnswer> {
    const parsed = WebhookCallStartRequestSchema.partial({ runId: true }).safeParse(raw)
    const call = WEBHOOK_CALL_ID_PATTERN.test(callId)
      ? await this.kv.get<CallRecord>(`whcall:${callId}`)
      : undefined
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    if (!call) {
      return { status: 404, body: { error: 'not_found' } }
    }
    const runId = parsed.data.runId
    if (call.state === 'started') {
      return call.runId && runId && call.runId !== runId
        ? { status: 409, body: { error: 'started_for_another_run', runId: call.runId } }
        : { status: 200, body: { started: true, ...(call.runId ? { runId: call.runId } : {}) } }
    }
    if (SETTLED.has(call.state)) {
      return { status: 410, body: { error: 'settled' } }
    }
    const now = this.now()
    const recent = ((await this.kv.get<{ hookId: string; at: number }[]>('whstarts')) ?? []).filter(
      (entry) => now - entry.at < HOUR_MS
    )
    const ofHook = recent.filter((entry) => entry.hookId === call.hookId)
    const hookCap = Math.min(WEBHOOK_RUN_CAPS.hookDefault, Math.floor((WEBHOOK_RUN_CAPS.account * 2) / 3))
    if (ofHook.length >= hookCap || recent.length >= WEBHOOK_RUN_CAPS.account) {
      const oldest = (ofHook.length >= hookCap ? ofHook : recent)[0]!.at
      call.state = 'waiting_capacity'
      await this.kv.put(`whcall:${callId}`, call)
      return { status: 200, body: { started: false, retryAt: oldest + HOUR_MS } }
    }
    call.state = 'started'
    if (runId) {
      call.runId = runId
    }
    await this.kv.put(`whcall:${callId}`, call)
    await this.kv.put('whstarts', [...recent, { hookId: call.hookId, at: now }])
    return { status: 200, body: { started: true, ...(runId ? { runId } : {}) } }
  }

  // ---- Hellos ---------------------------------------------------------------------------------

  /** A machine said hello: its listed hooks go live, and it hears which of its hooks were deleted. */
  async helloSeen(mid: string, hello: ConnectorHelloRequest): Promise<string[]> {
    const listed = new Set(
      (hello.triggers ?? []).filter((rule) => rule.source === 'webhook').map((rule) => rule.id)
    )
    for (const hook of await this.hooks()) {
      if (hook.mid !== mid) {
        continue
      }
      const next =
        listed.has(webhookRuleId(hook.hookId)) && (hook.state === 'pending' || hook.state === 'orphaned')
          ? 'live'
          : hook.state === 'live' && helloShowsHookRuleGone(hello, hook.hookId)
            ? 'orphaned'
            : hook.state
      if (next !== hook.state) {
        hook.state = next
        await this.kv.put(`wh:${hook.hookId}`, hook)
      }
    }
    const tombstones = (await this.kv.get<string[]>(`whtomb:${mid}`)) ?? []
    if (tombstones.length > 0) {
      await this.kv.delete(`whtomb:${mid}`)
    }
    return tombstones.filter((id) => WEBHOOK_HOOK_ID_PATTERN.test(id))
  }

  // ---- Callers --------------------------------------------------------------------------------

  private async countMinute(hookId: string, kind: keyof MinuteCounts): Promise<void> {
    const minute = Math.floor(this.now() / 60_000) * 60_000
    const key = `whmin:${hookId}:${minute}`
    const counts = (await this.kv.get<MinuteCounts>(key)) ?? { refused: 0, over_budget: 0, duplicate: 0 }
    counts[kind] += 1
    await this.kv.put(key, counts)
  }

  private keyMatches(hook: HookRecord, given: string | undefined): boolean {
    if (!given) {
      return false
    }
    if (timingSafeEqual(given, hook.key)) {
      return true
    }
    return Boolean(
      hook.previousKey &&
        hook.previousKeyExpiresAt &&
        hook.previousKeyExpiresAt > this.now() &&
        timingSafeEqual(given, hook.previousKey)
    )
  }

  private async record(hook: HookRecord, call: CallRecord, signatureValid: boolean): Promise<void> {
    if (call.envelope) {
      call.envelope = storedEnvelope(call.envelope)
    }
    await this.kv.put(`whcall:${call.callId}`, call)
    await this.kv.put(`whlog:${hook.hookId}:${pad(call.receivedAt)}:${call.callId}`, call.callId)
    hook.lastCall = { at: call.receivedAt, state: call.state, signatureValid }
    await this.kv.put(`wh:${hook.hookId}`, hook)
  }

  private async deliver(
    hook: HookRecord,
    call: CallRecord,
    rule: ConnectorWebhookTrigger | undefined
  ): Promise<void> {
    const graceMs = (rule?.graceMinutes ?? 0) * 60_000
    const view = { headers: call.envelope?.headers ?? {}, body: call.envelope?.body.value }
    const subject = rule ? webhookCallSubject(rule, view) : undefined
    await this.deps.account.enqueueTrigger(hook.mid, {
      callId: call.callId,
      hookId: hook.hookId,
      automationId: hook.automationId,
      botId: hook.botId,
      epoch: call.epoch,
      ...(call.sample ? { sample: true as const } : {}),
      ...(subject ? { subject: subject.slice(0, 256) } : {}),
      occurredAt: call.receivedAt,
      expiresAt:
        this.now() +
        Math.min(Math.max(graceMs, CONNECTOR_LIMITS.deliveryTtlMs), CONNECTOR_LIMITS.maxTriggerWaitMs)
    })
  }

  /** A call to the hook's public address. Answers what the caller reads: {callId, status}. */
  async receive(hookId: string, incoming: IncomingCall): Promise<HttpAnswer> {
    const hook = await this.hook(hookId)
    if (!hook) {
      return { status: 404, body: { error: 'not_found' } }
    }
    const headers: Record<string, string> = {}
    for (const [name, value] of Object.entries(incoming.headers)) {
      headers[name.toLowerCase()] = value
    }
    const bearer = /^Bearer\s+(\S+)$/i.exec(headers.authorization ?? '')?.[1]
    if (!this.keyMatches(hook, incoming.pathKey ?? bearer)) {
      await this.countMinute(hookId, 'refused')
      return { status: 401, body: { error: 'invalid_key' } }
    }
    const signatureValid = await verifyAdapterSignature(
      hook.adapter,
      hook.secret,
      headers,
      incoming.bodyText
    )
    if (!signatureValid) {
      await this.countMinute(hookId, 'refused')
      hook.lastCall = { at: this.now(), state: 'refused', signatureValid: false }
      await this.kv.put(`wh:${hook.hookId}`, hook)
      return { status: 401, body: { error: 'invalid_signature' } }
    }
    const deliveryId = DELIVERY_ID_HEADERS.map((name) => headers[name]).find(Boolean)
    const now = this.now()
    if (deliveryId) {
      const key = `whdup:${hookId}:${deliveryId.slice(0, 200)}`
      const seen = await this.kv.get<{ callId: string; at: number }>(key)
      if (seen && now - seen.at < DUPLICATE_WINDOW_MS) {
        await this.countMinute(hookId, 'duplicate')
        return { status: 200, body: { callId: seen.callId, status: 'duplicate' } }
      }
    }
    const callId = newCallId()
    if (deliveryId) {
      await this.kv.put(`whdup:${hookId}:${deliveryId.slice(0, 200)}`, { callId, at: now })
    }
    const body = readCallBody(incoming.contentType, incoming.bodyText)
    const envelope: WebhookEnvelope = {
      receivedAt: now,
      contentType: incoming.contentType?.slice(0, WEBHOOK_ENVELOPE_LIMITS.maxHeaderValueLength) ?? null,
      headers: keptHeaders(headers),
      body,
      truncated: false
    }
    const machine = await this.deps.account.machineRules(hook.mid)
    const rule = machine?.rules.find((entry) => entry.id === webhookRuleId(hook.hookId))
    const base = { callId, hookId, receivedAt: now, epoch: hook.epoch }
    if (hook.state === 'paused') {
      await this.record(hook, { ...base, state: 'paused' }, true)
      return { status: 200, body: { callId, status: 'paused' } }
    }
    if (hook.state !== 'live' || !rule) {
      await this.record(hook, { ...base, state: 'ignored', reason: 'not_listening' }, true)
      return { status: 200, body: { callId, status: 'ignored' } }
    }
    if (!matchesWebhookCall(rule, { headers: envelope.headers, body: body.value })) {
      await this.record(hook, { ...base, state: 'ignored', reason: 'filters' }, true)
      return { status: 200, body: { callId, status: 'ignored' } }
    }
    const call: CallRecord = { ...base, state: 'queued', envelope }
    await this.record(hook, call, true)
    await this.deliver(hook, call, rule)
    return { status: 200, body: { callId, status: 'queued' } }
  }
}

export const HOOK_ADAPTERS: readonly string[] = WEBHOOK_ADAPTERS
export { REDACTED_WEBHOOK_KEY }
