import { PRODUCT_NAME } from './product-name'
// One OctoTEK account's side of the connector: its machines' hellos, each machine's delivery queue,
// the GitHub threads its bots answer, and what comes back from the machines.
import {
  BARE_MENTION_TEXT,
  CONNECTOR_CONTRACT_VERSION,
  CONNECTOR_LIMITS,
  CONNECTOR_WAKE_FEATURE,
  CONNECTOR_WAKE_PATH,
  ConnectorAcksRequestSchema,
  ConnectorEventsRequestSchema,
  ConnectorHelloRequestSchema,
  ConnectorPollRequestSchema,
  ConnectorReplyRequestSchema,
  formatConnectorRef,
  matchesTrigger,
  type ConnectorAsker,
  type ConnectorBot,
  type ConnectorContextItem,
  type ConnectorConversation,
  type ConnectorDelivery,
  type ConnectorEvent,
  type ConnectorEventTrigger,
  type ConnectorPollResponse,
  type ConnectorSourceEvent,
  type ConnectorSourceTriggerEvent,
  type PrEvent
} from '@orca-cloud/connector-contract'
import { randomId, sha256Hex } from './crypto'
import type { Kv } from './kv'

/** What this cloud takes beyond the contract; a machine only uses what is listed. */
export const CLOUD_FEATURES = [
  'review',
  'actions',
  'refs',
  'triggers.inThread',
  'triggers.people',
  'triggers.own',
  'triggers.github2',
  'triggers.workflows',
  'triggers.except',
  // Turn answers come as `reply` events on /events, keyed by their answer delivery.
  'replies.outbox'
] as const

export const SAFETY_POLL_MS = 120_000
const UNSETTLED_LIMIT = 100

export type HttpAnswer = { status: number; body?: unknown }

export type MachineRecord = {
  mid: string
  helloRev: number
  features: string[]
  sources: string[]
  bots: ConnectorBot[]
  triggers: ConnectorEventTrigger[]
  hostName: string
  ownerName?: string
  lastSeenAt: number
  polledSinceHello: boolean
  eventSeq: number
}

/** A GitHub issue or pull request a conversation answers in. */
export type GitHubThread = {
  installationId: string
  repoId: string
  repoFullName: string
  number: number
  kind: 'issue' | 'pull_request'
}

/** A Slack conversation a colleague answers in: a thread, or a whole DM when threadTs is absent. */
export type SlackThread = {
  appId: string
  teamId: string
  channelId: string
  threadTs?: string
}

export type ConversationRecord = {
  externalId: string
  botId: string
  mid: string
  thread?: GitHubThread
  slack?: SlackThread
  /** The Slack message that asked last, which gets the finished mark. */
  askedTs?: string
  started: boolean
  linked: boolean
  createdAt: number
}

type DeliveryRecord = {
  deliveryId: string
  mid: string
  seq: number
  state: 'pending' | 'received'
  leasedUntil: number
  delivery: ConnectorDelivery
  /** For a person's request: the thread to tell when it can't be answered. */
  notify?: { thread?: GitHubThread; slack?: SlackThread; who: string }
}

/** How the account posts on Slack, as each colleague's own app. */
export type SlackPoster = {
  post(thread: SlackThread, text: string): Promise<{ id: string }>
  /** Swaps the pickup reaction on the asking message for the finished one. */
  finished?(thread: SlackThread, askedTs: string): Promise<void>
}

export type SlackMessageInput = {
  appId: string
  botId: string
  teamId: string
  installerUserId: string
  channelId: string
  channelType: 'im' | 'mpim' | 'channel' | 'group'
  ts: string
  threadTs?: string
  userId: string
  userName?: string
  avatarUrl?: string
  /** The words, with the colleague's mention taken out. */
  text: string
  /** It @mentioned the colleague (or is a DM, where every message is for it). */
  mentioned: boolean
  url?: string
  /** Earlier messages of the thread, for a conversation's first turn. */
  context?: ConnectorContextItem[]
}

export type SlackMessageOutcome =
  | { status: 'routed' }
  | { status: 'ignored' }
  | { status: 'not_allowed' }
  | { status: 'no_bot' }

/** How the account posts on GitHub (as the OctoTEK app). */
export type GitHubPoster = {
  comment(thread: GitHubThread, body: string): Promise<{ id: string; url?: string }>
  review(
    thread: GitHubThread,
    body: string,
    comments: { path: string; line: number; side?: 'LEFT' | 'RIGHT'; body: string }[]
  ): Promise<{ id: string; url?: string }>
}

export type MentionRequest = {
  thread: GitHubThread
  title: string
  /** The issue or pull request's own description. */
  body: string
  headRef?: string
  comment: {
    id: string
    kind: 'issue' | 'review'
    url: string
    authorId: string
    authorLogin: string
    avatarUrl?: string
    createdAt: number
  }
  /** The first word after the mention, when it names a bot. */
  handle?: string
  /** The words after the mention (and handle). */
  text: string
}

export type MentionOutcome =
  | { status: 'routed'; botName: string; owner: string }
  | { status: 'no_bot'; handle?: string }

export type GitHubEventInput = {
  installationId: string
  source: ConnectorSourceEvent
  event: Omit<ConnectorSourceTriggerEvent, 'fromOwner'>
  thread?: GitHubThread
}

const pad = (seq: number) => String(seq).padStart(16, '0')
export const placeIdOf = (botId: string) =>
  Buffer.from(JSON.stringify(['bot', botId])).toString('base64url')

function deliveryBytes(delivery: ConnectorDelivery): number {
  return JSON.stringify(delivery).length
}

export class Account {
  constructor(
    private readonly kv: Kv,
    private readonly deps: {
      account: string
      publicUrl: string
      /** The app's mention, e.g. @octotek-bots. */
      mention: string
      github: GitHubPoster
      slack?: SlackPoster
      now?: () => number
      /** A delivery is waiting for this machine. */
      wake?: (mid: string) => void
    }
  ) {}

  private now(): number {
    return this.deps.now?.() ?? Date.now()
  }

  machine(mid: string): Promise<MachineRecord | undefined> {
    return this.kv.get<MachineRecord>(`m:${mid}`)
  }

  async machines(): Promise<MachineRecord[]> {
    return [...(await this.kv.list<MachineRecord>({ prefix: 'm:' })).values()]
  }

  /** Every installation the account's bots work in, across its machines. */
  async installations(): Promise<string[]> {
    const ids = new Set<string>()
    for (const machine of await this.machines()) {
      for (const bot of machine.bots) {
        for (const workspace of bot.sharedAppWorkspaces ?? []) {
          if (workspace.source === 'github') {
            ids.add(workspace.workspaceId)
          }
        }
      }
    }
    return [...ids]
  }

  async hello(mid: string, raw: unknown): Promise<HttpAnswer> {
    const parsed = ConnectorHelloRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const hello = parsed.data
    if (hello.contract !== CONNECTOR_CONTRACT_VERSION) {
      return { status: 426, body: { error: 'client_too_old' } }
    }
    if (hello.botPages) {
      // This cloud doesn't list bots.pages, so it holds none.
      return { status: 409, body: { error: 'bot_pages_missing' } }
    }
    const earlier = await this.machine(mid)
    const rev = ((await this.kv.get<number>('rev')) ?? 0) + 1
    await this.kv.put('rev', rev)
    const triggers = (hello.triggers ?? []).filter(
      (rule): rule is ConnectorEventTrigger => rule.source === 'github'
    )
    const record: MachineRecord = {
      mid,
      helloRev: rev,
      features: hello.features,
      sources: hello.sources,
      bots: hello.bots ?? earlier?.bots ?? [],
      triggers,
      hostName: hello.hostName,
      ownerName: hello.ownerName,
      lastSeenAt: this.now(),
      polledSinceHello: false,
      eventSeq: -1
    }
    await this.kv.put(`m:${mid}`, record)
    const wake = hello.features.includes(CONNECTOR_WAKE_FEATURE)
      ? {
          wake: {
            wakeUrl: `${this.deps.publicUrl.replace(/^http/, 'ws')}${CONNECTOR_WAKE_PATH}`,
            safetyPollMs: SAFETY_POLL_MS
          }
        }
      : {}
    return { status: 200, body: { helloRev: rev, features: [...CLOUD_FEATURES], ...wake } }
  }

  /** The current hello of this machine, or the refusal to answer instead. */
  private async current(mid: string, helloRev: number): Promise<MachineRecord | HttpAnswer> {
    const machine = await this.machine(mid)
    if (!machine || machine.helloRev !== helloRev) {
      return { status: 409, body: { error: 'hello_required' } }
    }
    return machine
  }

  /**
   * One look at the machine's queue: what is due now, leased for leaseMs. Null when nothing is due,
   * so the caller may hold and look again.
   */
  async poll(mid: string, raw: unknown, heldMs: number, last: boolean): Promise<HttpAnswer | null> {
    const parsed = ConnectorPollRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const machine = await this.current(mid, parsed.data.helloRev)
    if (!('mid' in machine)) {
      return machine
    }
    const now = this.now()
    const records = [...(await this.kv.list<DeliveryRecord>({ prefix: `d:${mid}:` })).entries()]
    const due: DeliveryRecord[] = []
    let bytes = 0
    for (const [key, record] of records) {
      if (record.delivery.expiresAt <= now && record.state === 'pending') {
        await this.drop(key, record)
        if (record.notify) {
          await this.tell(
            record.notify,
            `Sorry ${record.notify.who}, this request expired before the computer that runs this colleague came online.`
          )
        }
        continue
      }
      if (
        record.state !== 'pending' ||
        record.leasedUntil > now ||
        due.length >= CONNECTOR_LIMITS.maxDeliveriesPerPoll
      ) {
        continue
      }
      const size = deliveryBytes(record.delivery)
      if (due.length > 0 && bytes + size > CONNECTOR_LIMITS.maxPollDeliveryBytes) {
        continue
      }
      bytes += size
      due.push(record)
    }
    const first = !machine.polledSinceHello
    if (due.length === 0 && !first && !last) {
      return null
    }
    for (const record of due) {
      record.leasedUntil = now + CONNECTOR_LIMITS.leaseMs
      await this.kv.put(`d:${mid}:${pad(record.seq)}`, record)
    }
    machine.lastSeenAt = now
    machine.polledSinceHello = true
    await this.kv.put(`m:${mid}`, machine)
    const unsettled = first
      ? records
          .filter(([, record]) => record.state === 'received')
          .slice(0, UNSETTLED_LIMIT)
          .map(([, record]) => ({
            deliveryId: record.deliveryId,
            conversation: record.delivery.conversation
          }))
      : undefined
    const response: ConnectorPollResponse = {
      v: 1,
      serverNow: now,
      holdMs: Math.min(heldMs, CONNECTOR_LIMITS.pollTimeoutMs - 1),
      ...(unsettled ? { unsettled } : {}),
      deliveries: due.map((record) => record.delivery)
    }
    return { status: 200, body: response }
  }

  async acks(mid: string, raw: unknown): Promise<HttpAnswer> {
    const parsed = ConnectorAcksRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const machine = await this.current(mid, parsed.data.helloRev)
    if (!('mid' in machine)) {
      return machine
    }
    for (const ack of parsed.data.acks) {
      const key = await this.kv.get<string>(`di:${ack.deliveryId}`)
      const record = key ? await this.kv.get<DeliveryRecord>(key) : undefined
      if (!key || !record || record.mid !== mid) {
        continue
      }
      if (ack.step === 'received') {
        record.state = 'received'
        await this.kv.put(key, record)
        continue
      }
      await this.drop(key, record)
      const { result } = ack
      if (record.notify && (result.outcome === 'refused' || result.outcome === 'unknown')) {
        await this.tell(
          record.notify,
          `Sorry ${record.notify.who}, this colleague couldn't take the request (${result.reason}).`
        )
      }
    }
    return { status: 204 }
  }

  async events(mid: string, raw: unknown): Promise<HttpAnswer> {
    const parsed = ConnectorEventsRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const machine = await this.current(mid, parsed.data.helloRev)
    if (!('mid' in machine)) {
      return machine
    }
    if (parsed.data.seq <= machine.eventSeq) {
      return { status: 204 }
    }
    for (const event of parsed.data.events) {
      if (event.kind === 'snapshot') {
        continue
      }
      const conversation = await this.conversation(event.conversation)
      if (!conversation) {
        continue
      }
      if (event.kind === 'reply') {
        await this.answer(conversation, event)
      } else if (event.kind === 'linked' || event.kind === 'unlinked') {
        conversation.linked = event.kind === 'linked'
        await this.kv.put(`c:${conversation.externalId}`, conversation)
      } else if (event.kind === 'turn-ended' && event.failure && placeOf(conversation)) {
        if (await this.firstPost(`t:${conversation.externalId}:${event.turnId}`)) {
          await this.tell(
            conversation,
            failureLine(event.failure.category, event.failure.agentName)
          )
        }
      } else if (
        event.kind === 'turn-ended' &&
        !event.stateOnly &&
        event.origin !== 'local' &&
        event.lastAssistantMessage?.trim() &&
        placeOf(conversation)
      ) {
        // A machine that sends its answer on the turn end itself (no reply outbox).
        if (await this.firstPost(`t:${conversation.externalId}:${event.turnId}`)) {
          await this.tell(conversation, withLinks(event.lastAssistantMessage, event.links))
        }
      }
    }
    machine.eventSeq = parsed.data.seq
    machine.lastSeenAt = this.now()
    await this.kv.put(`m:${mid}`, machine)
    return { status: 204 }
  }

  async replies(mid: string, raw: unknown): Promise<HttpAnswer> {
    const parsed = ConnectorReplyRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const reply = parsed.data
    const done = await this.kv.get<string>(`r:${reply.replyId}`)
    if (done) {
      return { status: 200, body: { status: 'posted', messageId: done } }
    }
    const conversation = await this.conversation(reply.conversation)
    if (!conversation || !placeOf(conversation) || !(await this.machine(mid))) {
      return { status: 409, body: { error: 'not_this_hosts_thread' } }
    }
    if (conversation.slack) {
      if (!this.deps.slack) {
        return { status: 409, body: { error: 'not_this_hosts_thread' } }
      }
      const text = reply.review
        ? `${reply.text}\n\n${reviewNotes(reply.review.comments)}`
        : reply.text
      const posted = await this.deps.slack.post(conversation.slack, text)
      await this.kv.put(`r:${reply.replyId}`, posted.id)
      return { status: 200, body: { status: 'posted', messageId: posted.id } }
    }
    const thread = conversation.thread!
    const posted =
      reply.review && thread.kind === 'pull_request'
        ? await this.deps.github.review(thread, reply.text, reply.review.comments)
        : await this.deps.github.comment(
            thread,
            reply.review ? `${reply.text}\n\n${reviewNotes(reply.review.comments)}` : reply.text
          )
    await this.kv.put(`r:${reply.replyId}`, posted.id)
    return { status: 200, body: { status: 'posted', messageId: posted.id } }
  }

  /** A turn's outcome for its deliveries: the answer, or a line when it couldn't give one. Posted once. */
  private async answer(
    conversation: ConversationRecord,
    reply: Extract<ConnectorEvent, { kind: 'reply' }>
  ): Promise<void> {
    if (!placeOf(conversation)) {
      return
    }
    const key = `a:${reply.answerDeliveryId}`
    const turnKey =
      reply.turnId !== undefined ? `t:${conversation.externalId}:${reply.turnId}` : undefined
    if (await this.kv.get(key)) {
      return
    }
    let body: string | null = null
    if (reply.outcome === 'answered' && reply.prose) {
      body = withLinks(reply.prose, reply.links)
    } else if (reply.outcome === 'failed' || reply.outcome === 'interrupted') {
      body = failureLine(reply.failure?.category ?? 'unknown', reply.failure?.agentName)
    } else if (reply.outcome === 'no_answer') {
      body = reply.toolsRan
        ? 'This colleague finished without writing an answer, after running some tools. Check the thread before relying on it.'
        : 'This colleague finished without writing an answer.'
    }
    await this.kv.put(key, '1')
    if (turnKey && !(await this.firstPost(turnKey))) {
      return
    }
    if (body) {
      await this.tell(conversation, body)
    }
    if (conversation.slack && conversation.askedTs) {
      await this.deps.slack
        ?.finished?.(conversation.slack, conversation.askedTs)
        .catch(() => undefined)
    }
  }

  /** True the first time a key is seen: one post per turn, whichever event carries it. */
  private async firstPost(key: string): Promise<boolean> {
    if (await this.kv.get(key)) {
      return false
    }
    await this.kv.put(key, '1')
    return true
  }

  async conversation(key: ConnectorConversation): Promise<ConversationRecord | undefined> {
    return key.source === 'github' || key.source === 'slack'
      ? this.kv.get<ConversationRecord>(`c:${key.externalId}`)
      : undefined
  }

  async defaultBot(githubUserId: string): Promise<string | null> {
    return (await this.kv.get<string>(`default:${githubUserId}`)) ?? null
  }

  async setDefaultBot(githubUserId: string, botId: string | null): Promise<HttpAnswer> {
    if (botId === null) {
      await this.kv.delete(`default:${githubUserId}`)
      return { status: 204 }
    }
    const bot = (await this.botsOnGitHub()).find((entry) => entry.bot.id === botId)
    if (!bot) {
      return { status: 404, body: { error: 'unknown_bot' } }
    }
    await this.kv.put(`default:${githubUserId}`, botId)
    return { status: 204 }
  }

  /** Every unpaused bot of the account's machines, with the machine that hosts it (newest hello wins). */
  async botsOnGitHub(): Promise<{ bot: ConnectorBot; machine: MachineRecord }[]> {
    const byId = new Map<string, { bot: ConnectorBot; machine: MachineRecord }>()
    const machines = (await this.machines()).sort((a, b) => a.helloRev - b.helloRev)
    for (const machine of machines) {
      if (!machine.sources.includes('github')) {
        continue
      }
      for (const bot of machine.bots) {
        if (!bot.paused) {
          byId.set(bot.id, { bot, machine })
        }
      }
    }
    return [...byId.values()]
  }

  /**
   * A comment that mentions the app: picks this account's bot for it, if any (named by handle, else
   * the asker's default when they are the owner), and queues the request for its machine.
   */
  async mention(request: MentionRequest, ownerUserIds: string[]): Promise<MentionOutcome> {
    const { thread, comment } = request
    const owner = ownerUserIds.includes(comment.authorId)
    const inInstallation = (await this.botsOnGitHub()).filter(({ bot }) =>
      (bot.sharedAppWorkspaces ?? []).some(
        (workspace) =>
          workspace.source === 'github' && workspace.workspaceId === thread.installationId
      )
    )
    const mayAsk = (bot: ConnectorBot): 'owner' | 'member' | null => {
      if (owner) {
        return 'owner'
      }
      const row = bot.sharedAppWorkspaces?.find(
        (workspace) =>
          workspace.source === 'github' && workspace.workspaceId === thread.installationId
      )
      return row?.members.includes(comment.authorId) ? 'member' : null
    }
    const handle = request.handle?.toLowerCase()
    const named = handle
      ? inInstallation.find(
          ({ bot }) => bot.handle?.toLowerCase() === handle || bot.name.toLowerCase() === handle
        )
      : undefined
    let chosen = named
    let text = request.text
    if (!named && handle) {
      // Not a bot's name: the word was the start of the request.
      text = [request.handle, request.text].filter(Boolean).join(' ')
    }
    if (!chosen && owner) {
      const fallback = await this.defaultBot(comment.authorId)
      chosen = inInstallation.find(({ bot }) => bot.id === fallback)
      chosen ??= inInstallation.length === 1 ? inInstallation[0] : undefined
    }
    if (!chosen && !owner) {
      const reachable = inInstallation.filter(({ bot }) => mayAsk(bot) !== null)
      chosen = reachable.length === 1 ? reachable[0] : undefined
    }
    const role = chosen ? mayAsk(chosen.bot) : null
    if (!chosen || !role) {
      return { status: 'no_bot', handle: named ? undefined : request.handle }
    }
    const { bot, machine } = chosen
    const externalId = await conversationId(thread, bot.id)
    const existing = await this.kv.get<ConversationRecord>(`c:${externalId}`)
    const bare = text.trim().length === 0
    const words = bare ? BARE_MENTION_TEXT : text.trim()
    const placeLabel = `${thread.repoFullName}#${thread.number}`
    const asker: ConnectorAsker = {
      userId: comment.authorId,
      name: comment.authorLogin,
      role,
      place: { kind: thread.kind, id: placeLabel },
      text: words,
      context: existing?.started
        ? []
        : [{ kind: 'issue', text: `${request.title}\n\n${request.body}`.trim().slice(0, 16_000) }],
      url: comment.url,
      ...(comment.avatarUrl ? { avatarUrl: comment.avatarUrl } : {}),
      messageRef: formatConnectorRef({
        source: 'github',
        workspaceId: thread.installationId,
        containerId: thread.repoId,
        threadId: String(thread.number),
        messageId: `${comment.kind === 'review' ? 'r' : 'c'}${comment.id}`
      }),
      note: askerNote(thread, request.headRef, this.deps.mention)
    }
    const conversation: ConnectorConversation = { source: 'github', externalId }
    const common = {
      conversation,
      expiresAt: this.now() + CONNECTOR_LIMITS.requestWaitMs,
      asker,
      askedAt: comment.createdAt,
      ...(bare ? { bareMention: true as const } : {})
    }
    await this.kv.put(`c:${externalId}`, {
      externalId,
      botId: bot.id,
      mid: machine.mid,
      thread,
      started: true,
      linked: existing?.linked ?? false,
      createdAt: existing?.createdAt ?? this.now()
    } satisfies ConversationRecord)
    await this.enqueue(
      machine.mid,
      (deliveryId, seq) =>
        existing?.started
          ? { ...common, deliveryId, seq, kind: 'send', text: words, mentioned: true }
          : {
              ...common,
              deliveryId,
              seq,
              kind: 'start',
              agent: bot.agent,
              placeId: placeIdOf(bot.id),
              prompt: words,
              mentioned: true
            },
      { thread, who: `@${comment.authorLogin}` }
    )
    return { status: 'routed', botName: bot.name, owner: machine.ownerName ?? '' }
  }

  /** A GitHub event: starts every matching automation rule of the account's bots there. */
  async githubEvent(
    input: GitHubEventInput,
    ownerUserIds: string[],
    appBotUserId: string
  ): Promise<number> {
    const byOwner = ownerUserIds.includes(input.event.actorId)
    let started = 0
    for (const machine of await this.machines()) {
      if (!machine.features.includes('trigger')) {
        continue
      }
      const bots = new Map(machine.bots.map((bot) => [bot.id, bot]))
      for (const rule of machine.triggers) {
        const bot = bots.get(rule.botId)
        const inInstallation = bot?.sharedAppWorkspaces?.some(
          (workspace) =>
            workspace.source === 'github' && workspace.workspaceId === input.installationId
        )
        if (!bot || bot.paused || !inInstallation) {
          continue
        }
        // On GitHub the bot works as its owner: only a rule that asks for the owner's own events gets them.
        if (byOwner && !rule.fromOwner) {
          continue
        }
        const owners = ownerUserIds.length > 0 ? ownerUserIds : ['']
        if (
          !owners.some((ownerUserId) =>
            matchesTrigger(rule, input.source, { botUserId: appBotUserId, ownerUserId })
          )
        ) {
          continue
        }
        const conversation = await this.triggerConversation(rule, input, machine.mid)
        const grace = Math.min(
          Math.max(rule.graceMinutes * 60_000, CONNECTOR_LIMITS.deliveryTtlMs),
          CONNECTOR_LIMITS.maxTriggerWaitMs
        )
        await this.enqueue(machine.mid, (deliveryId, seq) => ({
          deliveryId,
          seq,
          kind: 'trigger',
          expiresAt: this.now() + grace,
          conversation,
          automationId: rule.automationId,
          triggerId: rule.id,
          botId: rule.botId,
          ...(rule.inThread && input.thread ? { inThread: true as const } : {}),
          event: { ...input.event, ...(byOwner ? { fromOwner: true as const } : {}) }
        }))
        started += 1
      }
    }
    return started
  }

  private async triggerConversation(
    rule: ConnectorEventTrigger,
    input: GitHubEventInput,
    mid: string
  ): Promise<ConnectorConversation> {
    if (rule.inThread && input.thread) {
      const externalId = await conversationId(input.thread, rule.botId)
      const existing = await this.kv.get<ConversationRecord>(`c:${externalId}`)
      await this.kv.put(`c:${externalId}`, {
        externalId,
        botId: rule.botId,
        mid,
        thread: input.thread,
        started: true,
        linked: existing?.linked ?? false,
        createdAt: existing?.createdAt ?? this.now()
      } satisfies ConversationRecord)
      return { source: 'github', externalId }
    }
    const externalId = `ev-${(await sha256Hex(`${input.event.key}|${rule.id}`)).slice(0, 40)}`
    await this.kv.put(`c:${externalId}`, {
      externalId,
      botId: rule.botId,
      mid,
      started: true,
      linked: false,
      createdAt: this.now()
    } satisfies ConversationRecord)
    return { source: 'github', externalId }
  }

  /** A pull request one of the account's GitHub users opened changed: tell machines that track PRs. */
  async prEvent(event: PrEvent, installationId: string): Promise<number> {
    // A check passing says something only after it failed on this pull request.
    const failedKey = `fail:${event.repo.id}:${event.number}:${event.check ?? ''}`
    if (event.type === 'check_failed') {
      await this.kv.put(failedKey, this.now())
    } else if (event.type === 'check_passed') {
      if (!(await this.kv.delete(failedKey))) {
        return 0
      }
    }
    let sent = 0
    const externalId = `pr-${installationId}-${event.repo.id}-${event.number}`
    for (const machine of await this.machines()) {
      if (!machine.features.includes('prEvents')) {
        continue
      }
      await this.enqueue(machine.mid, (deliveryId, seq) => ({
        deliveryId,
        seq,
        kind: 'pr_event',
        expiresAt: this.now() + 60 * 60_000,
        conversation: { source: 'github', externalId },
        event
      }))
      sent += 1
    }
    return sent
  }

  /** The colleague's machine that hosts it now (newest hello wins), when it takes Slack. */
  async hostOf(botId: string): Promise<{ bot: ConnectorBot; machine: MachineRecord } | undefined> {
    let found: { bot: ConnectorBot; machine: MachineRecord } | undefined
    const machines = (await this.machines()).sort((a, b) => a.helloRev - b.helloRev)
    for (const machine of machines) {
      const bot = machine.sources.includes('slack')
        ? machine.bots.find((entry) => entry.id === botId)
        : undefined
      if (bot) {
        found = { bot, machine }
      }
    }
    return found
  }

  /**
   * A Slack message to a colleague's own app: a mention or DM starts or continues its conversation
   * in that thread; any other message counts only in a thread the colleague is already in.
   */
  async slackMessage(input: SlackMessageInput): Promise<SlackMessageOutcome> {
    const host = await this.hostOf(input.botId)
    if (!host || host.bot.paused) {
      return { status: 'no_bot' }
    }
    const { bot, machine } = host
    const dm = input.channelType === 'im'
    const rootTs = input.threadTs ?? (dm ? undefined : input.ts)
    const slack: SlackThread = {
      appId: input.appId,
      teamId: input.teamId,
      channelId: input.channelId,
      ...(rootTs ? { threadTs: rootTs } : {})
    }
    const externalId = await slackConversationId(slack, bot.id)
    const existing = await this.kv.get<ConversationRecord>(`c:${externalId}`)
    if (!input.mentioned && !existing?.started) {
      return { status: 'ignored' }
    }
    const role: 'owner' | 'member' | null =
      input.userId === input.installerUserId
        ? 'owner'
        : bot.members.includes(input.userId)
          ? 'member'
          : null
    if (!role) {
      return input.mentioned ? { status: 'not_allowed' } : { status: 'ignored' }
    }
    const bare = input.text.trim().length === 0
    const words = bare ? BARE_MENTION_TEXT : input.text.trim()
    const asker: ConnectorAsker = {
      userId: input.userId,
      ...(input.userName
        ? { name: input.userName.slice(0, CONNECTOR_LIMITS.maxDisplayTextLength) }
        : {}),
      role,
      place: { kind: SLACK_PLACE_KINDS[input.channelType], id: input.channelId },
      text: words,
      context: existing?.started ? [] : (input.context ?? []),
      ...(input.url ? { url: input.url } : {}),
      ...(input.avatarUrl ? { avatarUrl: input.avatarUrl } : {}),
      messageRef: formatConnectorRef({
        source: 'slack',
        workspaceId: input.teamId,
        containerId: input.channelId,
        ...(input.threadTs ? { threadId: input.threadTs } : {}),
        messageId: input.ts
      }),
      note: slackNote(input.channelType)
    }
    const conversation: ConnectorConversation = { source: 'slack', externalId }
    const common = {
      conversation,
      expiresAt: this.now() + CONNECTOR_LIMITS.requestWaitMs,
      asker,
      askedAt: Math.round(Number(input.ts) * 1000) || this.now(),
      ...(bare ? { bareMention: true as const } : {})
    }
    await this.kv.put(`c:${externalId}`, {
      externalId,
      botId: bot.id,
      mid: machine.mid,
      slack,
      askedTs: input.ts,
      started: true,
      linked: existing?.linked ?? false,
      createdAt: existing?.createdAt ?? this.now()
    } satisfies ConversationRecord)
    await this.enqueue(
      machine.mid,
      (deliveryId, seq) =>
        existing?.started
          ? {
              ...common,
              deliveryId,
              seq,
              kind: 'send',
              text: words,
              ...(input.mentioned ? { mentioned: true as const } : {})
            }
          : {
              ...common,
              deliveryId,
              seq,
              kind: 'start',
              agent: bot.agent,
              placeId: placeIdOf(bot.id),
              prompt: words,
              mentioned: input.mentioned
            },
      { slack, who: `<@${input.userId}>` }
    )
    return { status: 'routed' }
  }

  async enqueue(
    mid: string,
    build: (deliveryId: string, seq: number) => ConnectorDelivery,
    notify?: DeliveryRecord['notify']
  ): Promise<string> {
    const seq = ((await this.kv.get<number>(`seq:${mid}`)) ?? 0) + 1
    await this.kv.put(`seq:${mid}`, seq)
    const deliveryId = randomId()
    const key = `d:${mid}:${pad(seq)}`
    const record: DeliveryRecord = {
      deliveryId,
      mid,
      seq,
      state: 'pending',
      leasedUntil: 0,
      delivery: build(deliveryId, seq),
      ...(notify ? { notify } : {})
    }
    await this.kv.put(key, record)
    await this.kv.put(`di:${deliveryId}`, key)
    this.deps.wake?.(mid)
    return deliveryId
  }

  private async drop(key: string, record: DeliveryRecord): Promise<void> {
    await this.kv.delete(key)
    await this.kv.delete(`di:${record.deliveryId}`)
  }

  private async tell(
    where: { thread?: GitHubThread; slack?: SlackThread },
    body: string
  ): Promise<void> {
    try {
      if (where.slack) {
        await this.deps.slack?.post(where.slack, body)
      } else if (where.thread) {
        await this.deps.github.comment(where.thread, body)
      }
    } catch (error) {
      console.warn('[connector] could not post a note', error)
    }
  }
}

const SLACK_PLACE_KINDS = {
  im: 'direct_message',
  mpim: 'group_message',
  channel: 'public_channel',
  group: 'private_channel'
} as const

/** Where a conversation answers: a GitHub thread or a Slack one. */
function placeOf(conversation: ConversationRecord): GitHubThread | SlackThread | undefined {
  return conversation.thread ?? conversation.slack
}

/** A colleague's conversation in one Slack thread (or DM): short, opaque and stable. */
export async function slackConversationId(thread: SlackThread, botId: string): Promise<string> {
  const where = (await sha256Hex(`${thread.channelId}|${thread.threadTs ?? ''}`)).slice(0, 24)
  const bot = (await sha256Hex(botId)).slice(0, 16)
  return `sl-${thread.teamId}-${where}-${bot}`
}

function slackNote(channelType: SlackMessageInput['channelType']): string {
  const where =
    channelType === 'im'
      ? 'a direct message'
      : channelType === 'mpim'
        ? 'a group direct message'
        : 'a Slack channel thread'
  return `Asked on Slack in ${where}. Your reply is posted there, so write it for Slack: short, plain Markdown. Replies in this thread come back to you.`.slice(
    0,
    CONNECTOR_LIMITS.maxAskerNoteLength
  )
}

/** A bot's conversation in one GitHub thread: short and opaque, and the same every time. */
export async function conversationId(thread: GitHubThread, botId: string): Promise<string> {
  const bot = (await sha256Hex(botId)).slice(0, 16)
  return `gh-${thread.installationId}-${thread.repoId}-${thread.number}-${bot}`
}

function askerNote(thread: GitHubThread, headRef: string | undefined, mention: string): string {
  const where = `${thread.repoFullName}#${thread.number}`
  const branch = thread.kind === 'pull_request' && headRef ? ` Its branch is ${headRef}.` : ''
  return `Asked on GitHub in ${thread.kind === 'pull_request' ? 'pull request' : 'issue'} ${where}.${branch} Your reply is posted there as a comment. Use gh for anything else on GitHub; it acts as your owner. Never write ${mention} in what you post: it asks a colleague again.`.slice(
    0,
    CONNECTOR_LIMITS.maxAskerNoteLength
  )
}

function withLinks(text: string, links: { url: string; title: string }[] | undefined): string {
  if (!links || links.length === 0) {
    return text
  }
  const missing = links.filter((link) => !text.includes(link.url))
  return missing.length === 0
    ? text
    : `${text}\n\n${missing.map((link) => `- [${link.title}](${link.url})`).join('\n')}`
}

function reviewNotes(comments: { path: string; line: number; body: string }[]): string {
  return comments
    .map((comment) => `- \`${comment.path}:${comment.line}\` ${comment.body}`)
    .join('\n')
}

function failureLine(category: string, agentName: string | undefined): string {
  const agent = agentName ?? 'The agent'
  switch (category) {
    case 'usage_limit':
      return `${agent} hit its usage limit, so this colleague couldn't finish. It will pick up again once the limit resets.`
    case 'signed_out':
      return `${agent} is signed out on the owner's computer, so this colleague couldn't finish.`
    case 'not_set_up':
    case 'folder_missing':
      return `This colleague isn't fully set up on the owner's computer, so it couldn't finish.`
    default:
      return `This colleague ran into a problem and couldn't finish. Its owner can see what happened in ${PRODUCT_NAME}.`
  }
}
