// The Durable Object behind one account: runs Account on its storage, holds polls until a
// delivery arrives, and keeps each machine's wake socket.
import { DurableObject } from 'cloudflare:workers'
import {
  CONNECTOR_LIMITS,
  CONNECTOR_WAKE_CLOSE_CODE,
  CONNECTOR_WAKE_FRAME,
  CONNECTOR_WAKE_KEEPALIVE_ACK_FRAME,
  CONNECTOR_WAKE_KEEPALIVE_FRAME,
  CONNECTOR_WAKE_MAX_HOLD_MS,
  ConnectorActionRequestSchema,
  parseConnectorRef,
  type PrEvent
} from '@orca-cloud/connector-contract'
import {
  Account,
  type GitHubEventInput,
  type HttpAnswer,
  type MentionOutcome,
  type MentionRequest,
  type SlackMessageInput,
  type SlackMessageOutcome,
  type SlackPoster
} from './account'
import { appCredentialsFromEnv, type Env } from './env'
import { GitHubClient } from './github'
import { GitHubVerbs } from './github-verbs'
import type { Kv } from './kv'
import { slackCall, splitForSlack } from './slack'
import { slackCapabilities, SlackVerbs } from './slack-verbs'

// A poll with no wake socket is held this long at most, well under the machine's 70 s timeout.
const LONG_HOLD_MS = 25_000

export type AccountContext = { account: string; publicUrl: string; slug: string }

export class AccountObject extends DurableObject<Env> {
  private readonly waiters = new Map<string, Set<() => void>>()
  private readonly github: GitHubClient

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.github = new GitHubClient({
      credentials: async () =>
        appCredentialsFromEnv(env) ??
        (await env.DIRECTORY.get(env.DIRECTORY.idFromName('global')).app())
    })
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair(
        CONNECTOR_WAKE_KEEPALIVE_FRAME,
        CONNECTOR_WAKE_KEEPALIVE_ACK_FRAME
      )
    )
  }

  private get kv(): Kv {
    return this.ctx.storage as unknown as Kv
  }

  private core(context: AccountContext): Account {
    return new Account(this.kv, {
      account: context.account,
      publicUrl: context.publicUrl,
      mention: `@${context.slug}`,
      github: new GitHubVerbs(this.github, this.kv).poster(),
      slack: this.slackPoster(),
      wake: (mid) => this.wake(mid)
    })
  }

  private get directory() {
    return this.env.DIRECTORY.get(this.env.DIRECTORY.idFromName('global'))
  }

  /** Posts as the colleague's own app, in its thread; long answers go as several posts. */
  private slackPoster(): SlackPoster {
    return {
      post: async (thread, text) => {
        const app = await this.directory.slackApp(thread.appId)
        if (!app?.install) {
          throw new Error('slack app not installed')
        }
        let last = ''
        for (const part of splitForSlack(text)) {
          const posted = await slackCall<{ ts: string }>(
            'chat.postMessage',
            {
              channel: thread.channelId,
              thread_ts: thread.threadTs,
              markdown_text: part,
              unfurl_links: false
            },
            app.install.botToken
          )
          last = posted.ts
        }
        return { id: `${thread.channelId}:${last}` }
      },
      finished: async (thread, askedTs) => {
        const app = await this.directory.slackApp(thread.appId)
        if (!app?.install) {
          return
        }
        const at = { channel: thread.channelId, timestamp: askedTs }
        await slackCall('reactions.remove', { ...at, name: 'eyes' }, app.install.botToken).catch(
          () => undefined
        )
        await slackCall(
          'reactions.add',
          { ...at, name: 'white_check_mark' },
          app.install.botToken
        ).catch(() => undefined)
      }
    }
  }

  private wake(mid: string): void {
    for (const resolve of this.waiters.get(mid) ?? []) {
      resolve()
    }
    this.waiters.delete(mid)
    for (const socket of this.ctx.getWebSockets(mid)) {
      try {
        socket.send(CONNECTOR_WAKE_FRAME)
      } catch {
        // A socket closing as we send; the machine's safety poll covers it.
      }
    }
  }

  private waitFor(mid: string, ms: number): Promise<void> {
    return new Promise((resolve) => {
      const waiters = this.waiters.get(mid) ?? new Set()
      const done = () => {
        clearTimeout(timer)
        waiters.delete(done)
        resolve()
      }
      const timer = setTimeout(done, ms)
      waiters.add(done)
      this.waiters.set(mid, waiters)
    })
  }

  async hello(
    context: AccountContext,
    mid: string,
    body: unknown
  ): Promise<HttpAnswer & { installations: string[] }> {
    const core = this.core(context)
    const answer = await core.hello(mid, body)
    return { ...answer, installations: await core.installations() }
  }

  async poll(context: AccountContext, mid: string, body: unknown): Promise<HttpAnswer> {
    const core = this.core(context)
    const asked = (body as { holdMs?: unknown } | null)?.holdMs
    const limit =
      typeof asked === 'number'
        ? Math.max(0, Math.min(asked, CONNECTOR_WAKE_MAX_HOLD_MS))
        : Math.min(LONG_HOLD_MS, CONNECTOR_LIMITS.initialPollHoldMs)
    const started = Date.now()
    for (;;) {
      const held = Date.now() - started
      const answer = await core.poll(mid, body, held, held >= limit)
      if (answer) {
        return answer
      }
      await this.waitFor(mid, Math.max(0, limit - held))
    }
  }

  async acks(context: AccountContext, mid: string, body: unknown): Promise<HttpAnswer> {
    return this.core(context).acks(mid, body)
  }

  async events(context: AccountContext, mid: string, body: unknown): Promise<HttpAnswer> {
    return this.core(context).events(mid, body)
  }

  async replies(context: AccountContext, mid: string, body: unknown): Promise<HttpAnswer> {
    return this.core(context).replies(mid, body)
  }

  async actions(context: AccountContext, body: unknown): Promise<HttpAnswer> {
    const botId = (body as { botId?: unknown } | null)?.botId
    const bot = (await this.core(context).botsOnGitHub()).find(
      (entry) => entry.bot.id === botId
    )?.bot
    const installations = (bot?.sharedAppWorkspaces ?? [])
      .filter((workspace) => workspace.source === 'github')
      .map((workspace) => workspace.workspaceId)
    const parsed = ConnectorActionRequestSchema.safeParse(body)
    const slackApps =
      typeof botId === 'string'
        ? (await this.directory.slackAppsOf(context.account, botId)).filter(
            (app) => app.install && !app.removed
          )
        : []
    const github = new GitHubVerbs(this.github, this.kv)
    if (parsed.success && parsed.data.verb === 'capabilities') {
      const answer = await github.act(body, installations)
      const result = (answer.body as { result?: { sources?: unknown[] } }).result
      return slackApps.length > 0 && result?.sources
        ? {
            status: 200,
            body: { ok: true, result: { sources: [...result.sources, slackCapabilities(true)] } }
          }
        : answer
    }
    const ref = parsed.success && parsed.data.ref ? parseConnectorRef(parsed.data.ref) : null
    const slackLink = parsed.success && /slack\.com\/archives\//.test(parsed.data.ref ?? '')
    if (parsed.success && (ref?.source === 'slack' || slackLink)) {
      return new SlackVerbs(this.kv, slackApps).act(parsed.data)
    }
    return github.act(body, installations)
  }

  async defaultBot(context: AccountContext, githubUserId: string): Promise<string | null> {
    return this.core(context).defaultBot(githubUserId)
  }

  async setDefaultBot(
    context: AccountContext,
    githubUserId: string,
    botId: string | null
  ): Promise<HttpAnswer> {
    return this.core(context).setDefaultBot(githubUserId, botId)
  }

  async mention(
    context: AccountContext,
    request: MentionRequest,
    owners: string[]
  ): Promise<MentionOutcome> {
    return this.core(context).mention(request, owners)
  }

  async githubEvent(
    context: AccountContext,
    input: GitHubEventInput,
    owners: string[],
    appBotUserId: string
  ): Promise<number> {
    return this.core(context).githubEvent(input, owners, appBotUserId)
  }

  async slackMessage(
    context: AccountContext,
    input: SlackMessageInput
  ): Promise<SlackMessageOutcome> {
    return this.core(context).slackMessage(input)
  }

  /** The colleague's Who can ask list and whether a machine hosting it takes Slack now. */
  async slackBot(
    context: AccountContext,
    botId: string
  ): Promise<{ name: string; members: string[]; paused: boolean } | null> {
    const host = await this.core(context).hostOf(botId)
    return host ? { name: host.bot.name, members: host.bot.members, paused: host.bot.paused } : null
  }

  /** What an earlier try under this key recorded, if any (one post per post id). */
  async claimOnce(key: string): Promise<string | undefined> {
    return this.kv.get<string>(`once:${key}`)
  }

  async markOnce(key: string, value: string): Promise<void> {
    await this.kv.put(`once:${key}`, value)
  }

  async prEvent(context: AccountContext, event: PrEvent, installationId: string): Promise<number> {
    return this.core(context).prEvent(event, installationId)
  }

  /** The wake socket's upgrade, already checked by the worker; x-connector-mid names the machine. */
  async fetch(request: Request): Promise<Response> {
    const mid = request.headers.get('x-connector-mid')
    if (request.headers.get('upgrade') !== 'websocket' || !mid) {
      return new Response(null, { status: 400 })
    }
    for (const older of this.ctx.getWebSockets(mid)) {
      older.close(CONNECTOR_WAKE_CLOSE_CODE.REPLACED, 'replaced')
    }
    const pair = new WebSocketPair()
    this.ctx.acceptWebSocket(pair[1], [mid])
    return new Response(null, { status: 101, webSocket: pair[0] })
  }

  async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const size = typeof message === 'string' ? message.length : message.byteLength
    if (size > 1024) {
      socket.close(CONNECTOR_WAKE_CLOSE_CODE.FRAME_TOO_BIG, 'too big')
    }
  }

  async webSocketClose(socket: WebSocket, code: number): Promise<void> {
    try {
      socket.close(code === 1005 ? 1000 : code, 'closed')
    } catch {
      // Already closed.
    }
  }
}
