// Reads a GitHub App webhook into what the connector acts on: a mention of the app, automation
// events, and pull request events for their author's machines.
import {
  formatConnectorRef,
  type ConnectorSourceEvent,
  type PrEvent,
  type PrEventType
} from '@orca-cloud/connector-contract'
import type { GitHubEventInput, GitHubThread, MentionRequest } from './account'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Payload = Record<string, any>

export type WebhookRead = {
  installationId: string | null
  mention?: MentionRequest
  events: GitHubEventInput[]
  prEvent?: {
    event: Omit<PrEvent, 'headRef' | 'headSha'> & { headRef?: string; headSha?: string }
    /** The pull request's author, whose accounts get it. */
    authorId: string
  }
}

const TEXT_LIMIT = 4096

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.slice(0, TEXT_LIMIT) : undefined
}

/** Splits "… @app handle words" into the handle candidate and the rest; null when the app isn't named. */
export function readMention(body: string, slug: string): { handle?: string; text: string } | null {
  const pattern = new RegExp(`(^|[^\\w/-])@${slug.replace(/[-]/g, '\\-')}(?![\\w-])`, 'i')
  const match = pattern.exec(body)
  if (!match) {
    return null
  }
  const before = body.slice(0, match.index + match[1]!.length).trim()
  const after = body.slice(match.index + match[0].length).replace(/^[\s,:]+/, '')
  const word = /^([A-Za-z0-9][A-Za-z0-9-]{0,63})(?=$|[\s,:.!?])/.exec(after)
  const rest = word ? after.slice(word[0].length).replace(/^[\s,:]+/, '') : after
  return {
    ...(word ? { handle: word[1] } : {}),
    text: [before, rest].filter(Boolean).join('\n\n').trim()
  }
}

function threadOf(
  installationId: string,
  repo: Payload,
  number: number,
  isPr: boolean
): GitHubThread {
  return {
    installationId,
    repoId: String(repo.id),
    repoFullName: repo.full_name,
    number,
    kind: isPr ? 'pull_request' : 'issue'
  }
}

function sourceEvent(
  event: string,
  thread: GitHubThread | null,
  repo: Payload,
  installationId: string,
  actorId: string,
  extra: Partial<ConnectorSourceEvent> = {}
): ConnectorSourceEvent {
  return {
    source: 'github',
    event,
    actorId,
    in: repo.full_name,
    inRef: formatConnectorRef({
      source: 'github',
      workspaceId: installationId,
      containerId: String(repo.id)
    }),
    ...(thread
      ? {
          subject: `${thread.repoFullName}#${thread.number}`,
          subjectRef: formatConnectorRef({
            source: 'github',
            workspaceId: installationId,
            containerId: thread.repoId,
            threadId: String(thread.number)
          })
        }
      : {}),
    ...extra
  }
}

/** Reads one webhook; `slug` is the app's, whose own actions start nothing. */
export function readWebhook(
  name: string,
  guid: string,
  payload: Payload,
  slug: string,
  now: number
): WebhookRead {
  const installationId = payload.installation?.id ? String(payload.installation.id) : null
  const read: WebhookRead = { installationId, events: [] }
  const repo = payload.repository
  const sender = payload.sender
  if (!installationId || !repo || !sender || sender.login === `${slug}[bot]`) {
    return read
  }
  const actorId = String(sender.id)
  const actor = textOf(sender.login)
  const action: string = payload.action ?? ''
  const add = (
    event: string,
    thread: GitHubThread | null,
    details: {
      text?: string
      url?: string
      label?: string
      run?: string
      itemAuthorId?: string
      pr?: Payload
    }
  ) => {
    const key = `${guid}:${event}`.slice(0, 256)
    const pr = details.pr
    read.events.push({
      installationId,
      ...(thread ? { thread } : {}),
      source: sourceEvent(event, thread, repo, installationId, actorId, {
        ...(details.text ? { text: details.text } : {}),
        ...(details.label ? { label: details.label } : {}),
        ...(details.run ? { run: details.run } : {})
      }),
      event: {
        key,
        actorId,
        occurredAt: now,
        ...(actor ? { actor } : {}),
        place: repo.full_name,
        ...(thread
          ? {
              subject: formatConnectorRef({
                source: 'github',
                workspaceId: installationId,
                containerId: thread.repoId,
                threadId: String(thread.number)
              })
            }
          : {}),
        ...(details.url ? { url: details.url } : {}),
        ...(details.text ? { text: details.text } : {}),
        ...(pr?.head?.sha && pr?.head?.ref
          ? {
              pr: {
                repoId: String(repo.id),
                number: pr.number,
                headRef: String(pr.head.ref).slice(0, 256),
                headSha: pr.head.sha,
                ...(pr.head.repo?.id ? { headRepoId: String(pr.head.repo.id) } : {})
              }
            }
          : {})
      }
    })
  }
  const prEvent = (
    type: PrEventType,
    pr: Payload,
    details: { text?: string; url?: string; check?: string; reviewState?: string; key?: string }
  ) => {
    // Never a fork's: the machine works on the repo's own branches.
    if (!pr?.user || (pr.head?.repo?.id && pr.head.repo.id !== repo.id)) {
      return
    }
    read.prEvent = {
      authorId: String(pr.user.id),
      event: {
        key: (details.key ?? `${guid}:${type}`).slice(0, 256),
        type,
        ref: formatConnectorRef({
          source: 'github',
          workspaceId: installationId,
          containerId: String(repo.id),
          threadId: String(pr.number)
        }),
        repo: { id: String(repo.id), fullName: repo.full_name },
        number: pr.number,
        ...(pr.head?.ref ? { headRef: String(pr.head.ref).slice(0, 256) } : {}),
        ...(pr.head?.sha ? { headSha: pr.head.sha } : {}),
        ...(actor ? { actor } : {}),
        ...(String(pr.user.id) === actorId ? { fromAuthor: true as const } : {}),
        ...(details.check ? { check: details.check.slice(0, 200) } : {}),
        ...(details.reviewState ? { reviewState: details.reviewState } : {}),
        ...(details.url ? { url: details.url } : {}),
        ...(details.text ? { text: details.text } : {}),
        occurredAt: now
      }
    }
  }

  if (name === 'issue_comment' && action === 'created') {
    const issue = payload.issue
    const isPr = Boolean(issue.pull_request)
    const thread = threadOf(installationId, repo, issue.number, isPr)
    const comment = payload.comment
    add('comment', thread, { text: textOf(comment.body), url: comment.html_url })
    if (isPr) {
      prEvent(
        'comment',
        { number: issue.number, user: issue.user },
        { text: textOf(comment.body), url: comment.html_url }
      )
    }
    if (sender.type !== 'Bot') {
      const mention = readMention(comment.body ?? '', slug)
      if (mention) {
        read.mention = {
          thread,
          title: issue.title ?? '',
          body: textOf(issue.body) ?? '',
          comment: {
            id: String(comment.id),
            kind: 'issue',
            url: comment.html_url,
            authorId: actorId,
            authorLogin: sender.login,
            ...(sender.avatar_url ? { avatarUrl: sender.avatar_url } : {}),
            createdAt: Date.parse(comment.created_at) || now
          },
          ...mention
        }
        add('mentioned', thread, { text: textOf(comment.body), url: comment.html_url })
      }
    }
    return read
  }
  if (name === 'pull_request_review_comment' && action === 'created') {
    const pr = payload.pull_request
    const thread = threadOf(installationId, repo, pr.number, true)
    const comment = payload.comment
    add('review_comment', thread, { text: textOf(comment.body), url: comment.html_url, pr })
    prEvent('review_comment', pr, { text: textOf(comment.body), url: comment.html_url })
    if (sender.type !== 'Bot') {
      const mention = readMention(comment.body ?? '', slug)
      if (mention) {
        read.mention = {
          thread,
          title: pr.title ?? '',
          body: textOf(pr.body) ?? '',
          headRef: pr.head?.ref,
          comment: {
            id: String(comment.id),
            kind: 'review',
            url: comment.html_url,
            authorId: actorId,
            authorLogin: sender.login,
            ...(sender.avatar_url ? { avatarUrl: sender.avatar_url } : {}),
            createdAt: Date.parse(comment.created_at) || now
          },
          ...mention
        }
      }
    }
    return read
  }
  if (name === 'pull_request_review' && action === 'submitted') {
    const pr = payload.pull_request
    const review = payload.review
    const thread = threadOf(installationId, repo, pr.number, true)
    add('review', thread, { text: textOf(review.body), url: review.html_url, pr })
    prEvent('review', pr, {
      text: textOf(review.body),
      url: review.html_url,
      reviewState: review.state
    })
    return read
  }
  if (name === 'issues') {
    const issue = payload.issue
    const thread = threadOf(installationId, repo, issue.number, false)
    const details = { text: textOf(`${issue.title}\n\n${issue.body ?? ''}`), url: issue.html_url }
    if (action === 'opened') {
      add('issue_opened', thread, details)
    }
    if (action === 'closed') add('issue_closed', thread, details)
    if (action === 'assigned') {
      add('assigned', thread, details)
    }
    if (action === 'labeled')
      add('labeled', thread, { ...details, label: textOf(payload.label?.name) })
    return read
  }
  if (name === 'pull_request') {
    const pr = payload.pull_request
    const thread = threadOf(installationId, repo, pr.number, true)
    const details = { text: textOf(`${pr.title}\n\n${pr.body ?? ''}`), url: pr.html_url, pr }
    if (action === 'opened') {
      add('pr_opened', thread, details)
    }
    if (action === 'synchronize') add('pr_pushed', thread, details)
    if (action === 'ready_for_review') {
      add('pr_ready', thread, details)
    }
    if (action === 'review_requested') add('review_requested', thread, details)
    if (action === 'assigned') {
      add('assigned', thread, details)
    }
    if (action === 'labeled')
      add('labeled', thread, { ...details, label: textOf(payload.label?.name) })
    if (action === 'closed') {
      add(pr.merged ? 'pr_merged' : 'pr_closed', thread, details)
      prEvent(pr.merged ? 'merged' : 'closed', pr, { url: pr.html_url })
    }
    if (action === 'reopened') {
      prEvent('reopened', pr, { url: pr.html_url })
    }
    return read
  }
  if (name === 'check_run' && action === 'completed') {
    const run = payload.check_run
    const failed = ['failure', 'timed_out', 'cancelled', 'action_required'].includes(run.conclusion)
    for (const pr of (run.pull_requests ?? []).slice(0, 1)) {
      const thread = threadOf(installationId, repo, pr.number, true)
      const full = { ...pr, user: null }
      if (failed) {
        add('ci_failed', thread, {
          text: textOf(run.output?.summary ?? run.name),
          url: run.html_url,
          pr: full
        })
      }
      // The author isn't in a check run's payload; the router looks the pull request up.
      read.prEvent = {
        authorId: '',
        event: {
          key: `${guid}:${failed ? 'check_failed' : 'check_passed'}`,
          type: failed ? 'check_failed' : 'check_passed',
          ref: formatConnectorRef({
            source: 'github',
            workspaceId: installationId,
            containerId: String(repo.id),
            threadId: String(pr.number)
          }),
          repo: { id: String(repo.id), fullName: repo.full_name },
          number: pr.number,
          headRef: pr.head?.ref,
          headSha: pr.head?.sha ?? run.head_sha,
          check: textOf(run.name)?.slice(0, 200),
          url: run.html_url,
          ...(textOf(run.output?.summary) ? { text: textOf(run.output?.summary) } : {}),
          occurredAt: now
        }
      }
    }
    return read
  }
  if (name === 'check_suite' && action === 'completed') {
    const suite = payload.check_suite
    for (const pr of (suite.pull_requests ?? []).slice(0, 1)) {
      const thread = threadOf(installationId, repo, pr.number, true)
      const details = {
        url: repo.html_url,
        pr: { ...pr, head: { ...pr.head, sha: pr.head?.sha ?? suite.head_sha } }
      }
      add('ci_finished', thread, details)
      if (suite.conclusion === 'success') {
        add('ci_passed', thread, details)
      }
    }
    return read
  }
  if (name === 'workflow_run' && action === 'completed') {
    const run = payload.workflow_run
    add('workflow_finished', null, {
      text: textOf(`${run.name}: ${run.conclusion}`),
      url: run.html_url,
      run: String(run.id)
    })
    return read
  }
  if (
    name === 'deployment_status' &&
    ['success', 'failure', 'error'].includes(payload.deployment_status?.state)
  ) {
    add('deploy_finished', null, {
      text: textOf(
        `${payload.deployment?.environment ?? 'deploy'}: ${payload.deployment_status.state}`
      ),
      url: payload.deployment_status.target_url || undefined
    })
    return read
  }
  if (
    ['dependabot_alert', 'code_scanning_alert', 'secret_scanning_alert'].includes(name) &&
    action === 'created'
  ) {
    const alert = payload.alert
    add('security_alert', null, {
      text: textOf(
        alert?.security_advisory?.summary ??
          alert?.rule?.description ??
          alert?.secret_type_display_name ??
          name
      ),
      url: alert?.html_url
    })
    return read
  }
  return read
}
