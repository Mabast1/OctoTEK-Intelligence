import { PRODUCT_NAME } from './product-name'
// The shared verbs a colleague takes on Slack (POST /v1/connector/actions), as its own Slack app.
import {
  formatConnectorRef,
  parseConnectorRef,
  type ConnectorActionRequest
} from '@orca-cloud/connector-contract'
import type { Kv } from './kv'
import { plainSlackText, slackCall, SlackError, splitForSlack } from './slack'
import type { SlackApp } from './slack-store'

type Answer = { status: number; body: unknown }

const refuse = (refusal: string, message: string): Answer => ({
  status: 200,
  body: { ok: false, refusal, message }
})
const ok = (result: Record<string, unknown>): Answer => ({
  status: 200,
  body: { ok: true, result }
})

type SlackMessage = {
  ts: string
  thread_ts?: string
  user?: string
  bot_id?: string
  username?: string
  text?: string
}

type Target = { app: SlackApp; channelId: string; threadTs?: string; messageTs?: string }

export function slackCapabilities(installed: boolean) {
  const yes = { status: installed ? ('yes' as const) : ('no' as const), actor: 'bot' as const }
  const no = {
    status: 'no' as const,
    actor: 'bot' as const,
    reason: `Not on Slack in ${PRODUCT_NAME} yet.`
  }
  return {
    source: 'slack' as const,
    verbs: {
      reply: yes,
      read: yes,
      post: yes,
      react: yes,
      edit: yes,
      delete: yes,
      find: yes,
      attach: no,
      set: no,
      check: no
    }
  }
}

export class SlackVerbs {
  constructor(
    private readonly kv: Kv,
    /** The colleague's installed apps, one per workspace. */
    private readonly apps: SlackApp[]
  ) {}

  private resolve(input: string): Target | null {
    const ref = parseConnectorRef(input)
    if (ref?.source === 'slack') {
      const app = this.apps.find((entry) => entry.teamId === ref.workspaceId)
      return app && ref.containerId !== 'workspace'
        ? {
            app,
            channelId: ref.containerId,
            ...(ref.threadId ? { threadTs: ref.threadId } : {}),
            ...(ref.messageId ? { messageTs: ref.messageId } : {})
          }
        : null
    }
    // A Slack link: https://<team>.slack.com/archives/C123/p1712000000000100[?thread_ts=…]
    const link = /\/archives\/([A-Z0-9]+)(?:\/p(\d{10})(\d{6}))?(?:\?.*thread_ts=([\d.]+))?/.exec(
      input
    )
    const app = this.apps[0]
    if (!link || !app) {
      return null
    }
    const messageTs = link[2] ? `${link[2]}.${link[3]}` : undefined
    return {
      app,
      channelId: link[1]!,
      ...(link[4] ? { threadTs: link[4] } : messageTs ? { threadTs: messageTs } : {}),
      ...(messageTs ? { messageTs } : {})
    }
  }

  private view(target: Target, messageTs?: string) {
    return {
      ref: formatConnectorRef({
        source: 'slack',
        workspaceId: target.app.teamId,
        containerId: target.channelId,
        ...(target.threadTs ? { threadId: target.threadTs } : {}),
        ...(messageTs ? { messageId: messageTs } : {})
      }),
      label: `#${target.channelId}`
    }
  }

  async act(request: ConnectorActionRequest): Promise<Answer> {
    if (this.apps.length === 0) {
      return refuse(
        'not_installed',
        `This colleague is not on Slack yet: set it up in ${PRODUCT_NAME}.`
      )
    }
    const target = request.ref ? this.resolve(request.ref) : null
    if (request.ref && !target) {
      return refuse(
        'not_found',
        'No Slack channel or thread by that name that this colleague can reach.'
      )
    }
    try {
      return await this.verb(request, target)
    } catch (error) {
      if (error instanceof SlackError) {
        return refuse(`slack_${error.code}`, `Slack refused it (${error.code}).`)
      }
      throw error
    }
  }

  private async verb(request: ConnectorActionRequest, target: Target | null): Promise<Answer> {
    const { args } = request
    switch (request.verb) {
      case 'read':
        return target
          ? this.read(target, args.limit ?? 30)
          : refuse('ref_required', 'Name a Slack channel or thread to read.')
      case 'post': {
        if (!target || !args.text) {
          return refuse('ref_required', 'Name a Slack channel or thread, and the text to post.')
        }
        const key = args.postId ? `slack-post:${args.postId}` : null
        const earlier = key ? await this.kv.get<string>(key) : undefined
        let ts = earlier
        if (!ts) {
          for (const part of splitForSlack(args.text)) {
            const posted = await slackCall<{ ts: string }>(
              'chat.postMessage',
              {
                channel: target.channelId,
                thread_ts: target.threadTs,
                markdown_text: part,
                unfurl_links: false
              },
              target.app.install!.botToken
            )
            ts = posted.ts
          }
          if (key && ts) {
            await this.kv.put(key, ts)
          }
        }
        return ok({ target: this.view(target, ts) })
      }
      case 'react': {
        const name = args.emoji?.replace(/^:|:$/g, '').trim()
        if (!target?.messageTs || !name) {
          return refuse('ref_required', 'Name the Slack message to react to, and the emoji.')
        }
        try {
          await slackCall(
            'reactions.add',
            { channel: target.channelId, timestamp: target.messageTs, name },
            target.app.install!.botToken
          )
        } catch (error) {
          if (!(error instanceof SlackError && error.code === 'already_reacted')) {
            throw error
          }
        }
        return ok({ target: this.view(target, target.messageTs) })
      }
      case 'edit':
      case 'delete': {
        if (!target?.messageTs || (request.verb === 'edit' && !args.text)) {
          return refuse(
            'ref_required',
            'Name the message (its link or ref). Only its own can change.'
          )
        }
        await slackCall(
          request.verb === 'edit' ? 'chat.update' : 'chat.delete',
          {
            channel: target.channelId,
            ts: target.messageTs,
            ...(request.verb === 'edit' ? { markdown_text: args.text } : {})
          },
          target.app.install!.botToken
        )
        return ok({ target: this.view(target, target.messageTs) })
      }
      case 'find':
        return this.find(args.search?.text ?? args.text)
      default:
        return refuse('unsupported', `Slack doesn't take ${request.verb} here yet.`)
    }
  }

  private async read(target: Target, limit: number): Promise<Answer> {
    const token = target.app.install!.botToken
    const count = Math.min(Math.max(limit, 1), 100)
    const answer = target.threadTs
      ? await slackCall<{ messages: SlackMessage[]; has_more?: boolean }>(
          'conversations.replies',
          { channel: target.channelId, ts: target.threadTs, limit: count },
          token
        )
      : await slackCall<{ messages: SlackMessage[]; has_more?: boolean }>(
          'conversations.history',
          { channel: target.channelId, limit: count },
          token
        )
    const messages = (target.threadTs ? answer.messages : [...answer.messages].reverse()).map(
      (message) => ({
        ...this.view(target, message.ts),
        author: message.user ? `<@${message.user}>` : (message.username ?? 'app'),
        text: plainSlackText(message.text ?? ''),
        at: Math.round(Number(message.ts) * 1000)
      })
    )
    return ok({
      target: this.view(target),
      messages,
      ...(answer.has_more ? { note: 'There are more messages than these.' } : {})
    })
  }

  private async find(words: string | undefined): Promise<Answer> {
    const wanted = words?.replace(/^#/, '').toLowerCase()
    const matches = []
    for (const app of this.apps) {
      const answer = await slackCall<{
        channels: { id: string; name: string; is_member?: boolean }[]
      }>(
        'conversations.list',
        { types: 'public_channel,private_channel', exclude_archived: true, limit: 200 },
        app.install!.botToken
      )
      for (const channel of answer.channels) {
        if (wanted && !channel.name.toLowerCase().includes(wanted)) {
          continue
        }
        matches.push({
          ref: formatConnectorRef({
            source: 'slack',
            workspaceId: app.teamId,
            containerId: channel.id
          }),
          label: `#${channel.name}${channel.is_member ? '' : ' (not a member: invite it first)'}`,
          ...(wanted && channel.name.toLowerCase() === wanted ? { exact: true as const } : {})
        })
      }
    }
    return ok({ matches: matches.slice(0, 50) })
  }
}
