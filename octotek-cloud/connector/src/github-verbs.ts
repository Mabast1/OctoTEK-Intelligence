import { PRODUCT_NAME } from './product-name'
// The shared verbs a bot takes on GitHub (POST /v1/connector/actions), as the OctoTEK app.
import {
  ConnectorActionRequestSchema,
  formatConnectorRef,
  parseConnectorRef,
  type ConnectorActionRequest,
  type ConnectorRef
} from '@orca-cloud/connector-contract'
import type { GitHubPoster, GitHubThread } from './account'
import { GitHubError, type GitHubClient } from './github'
import type { Kv } from './kv'

type Answer = { status: number; body: unknown }

const refuse = (refusal: string, message: string): Answer => ({
  status: 200,
  body: { ok: false, refusal, message }
})
const ok = (result: Record<string, unknown>): Answer => ({
  status: 200,
  body: { ok: true, result }
})

// GitHub's reaction names, by the emoji or shortcode a bot gives.
const REACTIONS: Record<string, string> = {
  '+1': '+1',
  thumbsup: '+1',
  '👍': '+1',
  '-1': '-1',
  thumbsdown: '-1',
  '👎': '-1',
  laugh: 'laugh',
  smile: 'laugh',
  '😄': 'laugh',
  confused: 'confused',
  '😕': 'confused',
  heart: 'heart',
  '❤️': 'heart',
  hooray: 'hooray',
  tada: 'hooray',
  '🎉': 'hooray',
  rocket: 'rocket',
  '🚀': 'rocket',
  eyes: 'eyes',
  '👀': 'eyes'
}

export function reactionOf(emoji: string): string | null {
  return (
    REACTIONS[emoji.replace(/^:|:$/g, '').trim().toLowerCase()] ?? REACTIONS[emoji.trim()] ?? null
  )
}

/** The GitHub thread and message an action names: a ref, a link, or owner/repo#number. */
export type GitHubTarget = { thread: GitHubThread; message?: { kind: 'c' | 'r'; id: string } }

export class GitHubVerbs {
  constructor(
    private readonly github: GitHubClient,
    private readonly kv: Kv
  ) {}

  poster(): GitHubPoster {
    return {
      comment: async (thread, body) => {
        const answer = await this.github.asInstallation<{ id: number; html_url: string }>(
          thread.installationId,
          `/repos/${thread.repoFullName}/issues/${thread.number}/comments`,
          { method: 'POST', body: { body } }
        )
        return { id: `c${answer.id}`, url: answer.html_url }
      },
      review: async (thread, body, comments) => {
        const answer = await this.github.asInstallation<{ id: number; html_url: string }>(
          thread.installationId,
          `/repos/${thread.repoFullName}/pulls/${thread.number}/reviews`,
          {
            method: 'POST',
            body: {
              body,
              event: 'COMMENT',
              comments: comments.map((comment) => ({
                path: comment.path,
                line: comment.line,
                side: comment.side ?? 'RIGHT',
                body: comment.body
              }))
            }
          }
        )
        return { id: `v${answer.id}`, url: answer.html_url }
      }
    }
  }

  /** A ref, link or owner/repo#number, read as a thread inside one of `installations`. */
  async resolve(input: string, installations: string[]): Promise<GitHubTarget | null> {
    const ref = parseConnectorRef(input)
    if (ref?.source === 'github') {
      return this.fromRef(ref, installations)
    }
    const link =
      /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/(?:issues|pull)\/(\d+)(?:#(issuecomment|discussion_r)-?(\d+))?/.exec(
        input.trim()
      )
    const short = /^([\w.-]+\/[\w.-]+)#(\d+)$/.exec(input.trim())
    const fullName = link?.[1] ?? short?.[1]
    const number = Number(link?.[2] ?? short?.[2])
    if (!fullName || !number) {
      return null
    }
    for (const installationId of installations) {
      try {
        const repo = await this.github.asInstallation<{ id: number; full_name: string }>(
          installationId,
          `/repos/${fullName}`
        )
        const thread = await this.threadOf(installationId, String(repo.id), repo.full_name, number)
        const message: GitHubTarget['message'] = link?.[4]
          ? { kind: link[3] === 'discussion_r' ? 'r' : 'c', id: link[4] }
          : undefined
        return { thread, ...(message ? { message } : {}) }
      } catch (error) {
        if (!(error instanceof GitHubError) || error.status !== 404) {
          throw error
        }
      }
    }
    return null
  }

  private async fromRef(ref: ConnectorRef, installations: string[]): Promise<GitHubTarget | null> {
    if (!installations.includes(ref.workspaceId) || !ref.threadId) {
      return null
    }
    const repo = await this.github.asInstallation<{ full_name: string }>(
      ref.workspaceId,
      `/repositories/${ref.containerId}`
    )
    const thread = await this.threadOf(
      ref.workspaceId,
      ref.containerId,
      repo.full_name,
      Number(ref.threadId)
    )
    const kind = ref.messageId?.[0]
    const message: GitHubTarget['message'] =
      ref.messageId && (kind === 'c' || kind === 'r')
        ? { kind, id: ref.messageId.slice(1) }
        : undefined
    return { thread, ...(message ? { message } : {}) }
  }

  private async threadOf(
    installationId: string,
    repoId: string,
    repoFullName: string,
    number: number
  ): Promise<GitHubThread> {
    const issue = await this.github.asInstallation<{ pull_request?: unknown }>(
      installationId,
      `/repos/${repoFullName}/issues/${number}`
    )
    return {
      installationId,
      repoId,
      repoFullName,
      number,
      kind: issue.pull_request ? 'pull_request' : 'issue'
    }
  }

  /** One verb for a bot that works in `installations`; a verb GitHub doesn't take is refused. */
  async act(raw: unknown, installations: string[]): Promise<Answer> {
    const parsed = ConnectorActionRequestSchema.safeParse(raw)
    if (!parsed.success) {
      return { status: 400, body: { error: 'invalid_request' } }
    }
    const request = parsed.data
    if (request.verb === 'capabilities') {
      return ok({ sources: [capabilities(installations.length > 0)] })
    }
    if (installations.length === 0) {
      return refuse(
        'not_installed',
        `This colleague is not on GitHub yet: turn GitHub on for it in ${PRODUCT_NAME}.`
      )
    }
    if (
      request.ref &&
      parseConnectorRef(request.ref) &&
      parseConnectorRef(request.ref)?.source !== 'github'
    ) {
      return refuse('unsupported', `${PRODUCT_NAME} connects only GitHub so far.`)
    }
    try {
      return await this.verb(request, installations)
    } catch (error) {
      if (error instanceof GitHubError) {
        return refuse(`github_${error.status}`, `GitHub refused it (${error.status}).`)
      }
      throw error
    }
  }

  private async verb(request: ConnectorActionRequest, installations: string[]): Promise<Answer> {
    const target = request.ref ? await this.resolve(request.ref, installations) : null
    if (request.ref && !target) {
      return refuse(
        'not_found',
        `No GitHub issue or pull request by that name that ${PRODUCT_NAME} can reach.`
      )
    }
    const { args } = request
    switch (request.verb) {
      case 'read':
        return target
          ? this.read(target, args.limit ?? 30)
          : refuse('ref_required', 'Name an issue or pull request to read.')
      case 'post': {
        if (!target || !args.text) {
          return refuse('ref_required', 'Name an issue or pull request, and the text to post.')
        }
        const key = args.postId ? `post:${args.postId}` : null
        const earlier = key ? await this.kv.get<{ id: string; url?: string }>(key) : undefined
        const posted = earlier ?? (await this.poster().comment(target.thread, args.text))
        if (key && !earlier) {
          await this.kv.put(key, posted)
        }
        return ok({
          target: this.view(target.thread, posted.id),
          ...(posted.url ? { url: posted.url } : {})
        })
      }
      case 'react': {
        const content = args.emoji ? reactionOf(args.emoji) : null
        if (!target || !content) {
          return refuse(
            'unsupported_emoji',
            'GitHub takes only +1, -1, laugh, confused, heart, hooray, rocket and eyes.'
          )
        }
        const { thread, message } = target
        const path = message
          ? message.kind === 'r'
            ? `/repos/${thread.repoFullName}/pulls/comments/${message.id}/reactions`
            : `/repos/${thread.repoFullName}/issues/comments/${message.id}/reactions`
          : `/repos/${thread.repoFullName}/issues/${thread.number}/reactions`
        await this.github.asInstallation(thread.installationId, path, {
          method: 'POST',
          body: { content }
        })
        return ok({
          target: this.view(thread, message ? `${message.kind}${message.id}` : undefined)
        })
      }
      case 'edit':
      case 'delete': {
        if (!target?.message || (request.verb === 'edit' && !args.text)) {
          return refuse('ref_required', 'Name the comment (its link or ref).')
        }
        const { thread, message } = target
        const path =
          message.kind === 'r'
            ? `/repos/${thread.repoFullName}/pulls/comments/${message.id}`
            : `/repos/${thread.repoFullName}/issues/comments/${message.id}`
        await this.github.asInstallation(thread.installationId, path, {
          method: request.verb === 'edit' ? 'PATCH' : 'DELETE',
          ...(request.verb === 'edit' ? { body: { body: args.text } } : {})
        })
        return ok({ target: this.view(thread, `${message.kind}${message.id}`) })
      }
      case 'find':
        return this.find(request, installations, target)
      default:
        return refuse(
          'unsupported',
          `GitHub doesn't take ${request.verb} here. Use gh for it; it acts as your owner.`
        )
    }
  }

  private view(thread: GitHubThread, messageId?: string) {
    return {
      ref: formatConnectorRef({
        source: 'github',
        workspaceId: thread.installationId,
        containerId: thread.repoId,
        threadId: String(thread.number),
        ...(messageId ? { messageId } : {})
      }),
      label: `${thread.repoFullName}#${thread.number}`
    }
  }

  private async read(target: GitHubTarget, limit: number): Promise<Answer> {
    const { thread } = target
    const issue = await this.github.asInstallation<{
      title: string
      body: string | null
      html_url: string
      state: string
      user: { login: string } | null
      labels: { name: string }[]
      assignee: { login: string } | null
      created_at: string
    }>(thread.installationId, `/repos/${thread.repoFullName}/issues/${thread.number}`)
    const comments = await this.github.asInstallation<
      {
        id: number
        body: string
        html_url: string
        user: { login: string } | null
        created_at: string
      }[]
    >(
      thread.installationId,
      `/repos/${thread.repoFullName}/issues/${thread.number}/comments?per_page=${Math.min(limit, 100)}`
    )
    const messages = [
      {
        ...this.view(thread),
        author: issue.user?.login ?? 'ghost',
        text: `${issue.title}\n\n${issue.body ?? ''}`.trim(),
        at: Date.parse(issue.created_at),
        url: issue.html_url
      },
      ...comments.map((comment) => ({
        ...this.view(thread, `c${comment.id}`),
        author: comment.user?.login ?? 'ghost',
        text: comment.body,
        at: Date.parse(comment.created_at),
        url: comment.html_url
      }))
    ]
    return ok({
      target: this.view(thread),
      messages,
      facts: {
        url: issue.html_url,
        state: { name: issue.state, type: issue.state === 'open' ? 'started' : 'completed' },
        labels: issue.labels.map((label) => label.name),
        ...(issue.assignee ? { assignee: issue.assignee.login } : {})
      },
      ...(comments.length >= limit ? { note: 'There may be more comments than these.' } : {})
    })
  }

  private async find(
    request: ConnectorActionRequest,
    installations: string[],
    target: GitHubTarget | null
  ): Promise<Answer> {
    const words = request.args.search?.text ?? request.args.text
    if (target && !words) {
      return ok({ matches: [{ ...this.view(target.thread), exact: true }] })
    }
    const repos: { installationId: string; fullName: string; id: number }[] = []
    for (const installationId of installations) {
      const answer = await this.github.asInstallation<{
        repositories: { id: number; full_name: string }[]
      }>(installationId, '/installation/repositories?per_page=100')
      repos.push(
        ...answer.repositories.map((repo) => ({
          installationId,
          fullName: repo.full_name,
          id: repo.id
        }))
      )
    }
    if (request.args.of === 'place' || !words) {
      const wanted = words?.toLowerCase()
      return ok({
        matches: repos
          .filter((repo) => !wanted || repo.fullName.toLowerCase().includes(wanted))
          .slice(0, 50)
          .map((repo) => ({
            ref: formatConnectorRef({
              source: 'github',
              workspaceId: repo.installationId,
              containerId: String(repo.id)
            }),
            label: repo.fullName,
            ...(wanted && repo.fullName.toLowerCase() === wanted ? { exact: true as const } : {})
          }))
      })
    }
    const scope = target
      ? [repos.find((repo) => repo.fullName === target.thread.repoFullName)!]
      : repos.slice(0, 5)
    const matches = []
    for (const repo of scope.filter(Boolean)) {
      const query = encodeURIComponent(`${words} repo:${repo.fullName}`)
      const found = await this.github.asInstallation<{
        items: { number: number; title: string; body: string | null }[]
      }>(repo.installationId, `/search/issues?q=${query}&per_page=10`)
      matches.push(
        ...found.items.map((item) => ({
          ref: formatConnectorRef({
            source: 'github',
            workspaceId: repo.installationId,
            containerId: String(repo.id),
            threadId: String(item.number)
          }),
          label: `${repo.fullName}#${item.number} ${item.title}`.slice(0, 200),
          text: (item.body ?? '').slice(0, 500)
        }))
      )
    }
    return ok({ matches })
  }
}

function capabilities(installed: boolean) {
  const yes = { status: installed ? ('yes' as const) : ('no' as const), actor: 'bot' as const }
  const no = {
    status: 'no' as const,
    actor: 'bot' as const,
    reason: 'Use gh; it acts as your owner.'
  }
  return {
    source: 'github' as const,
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
