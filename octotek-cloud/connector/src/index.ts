import { PRODUCT_NAME } from './product-name'
// OctoTEK's connector service: the desktop's /v1/connector routes, GitHub's webhooks and the
// browser steps of connecting GitHub. State lives in Durable Objects (account-object, directory-object).
import {
  CONNECTOR_CONNECT_LOOPBACK_PATH,
  CONNECTOR_LIMITS,
  CONNECTOR_WAKE_PATH,
  CONNECTOR_WAKE_TOKEN_AUDIENCE,
  ConnectorConnectRedeemRequestSchema,
  ConnectorConnectStartRequestSchema,
  GITHUB_LOGIN_PATTERN,
  PrEventSchema,
  type ConnectorConnectRedeem
} from '@orca-cloud/connector-contract'
import type { AccountContext } from './account-object'
import { JwksCache, verifyEs256, verifyGitHubSignature } from './crypto'
import type { GitHubLink } from './directory'
import {
  appCredentialsFromEnv,
  readServiceConfig,
  type Env,
  type GitHubAppCredentials,
  type ServiceConfig
} from './env'
import { GitHubClient, GitHubError, type GitHubInstallation } from './github'
import { readWebhook } from './github-webhook'
import { appSetupPage, messagePage, openAppPage } from './pages'
import * as slack from './slack-routes'

export { AccountObject } from './account-object'
export { DirectoryObject } from './directory-object'

export const CONNECTOR_TOKEN_AUDIENCE = 'orca-connector'
const MACHINE_ID = /^[A-Za-z0-9_-]{16,64}$/
const INSTALLS_FRESH_MS = 10 * 60_000
// Until the app is installed somewhere, look again soon: the person is likely installing it now.
const INSTALLS_PENDING_MS = 10_000

type Caller = { account: string; mid: string }

function json(status: number, body?: unknown): Response {
  return body === undefined
    ? new Response(null, { status })
    : new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
      })
}

const notFound = () => new Response(null, { status: 404 })

let jwks: { url: string; cache: JwksCache } | null = null
function jwksFor(url: string): JwksCache {
  if (jwks?.url !== url) {
    jwks = { url, cache: new JwksCache(url) }
  }
  return jwks.cache
}

async function caller(
  request: Request,
  config: ServiceConfig,
  audience: string
): Promise<Caller | null> {
  const token = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]?.trim()
  if (!token) {
    return null
  }
  const claims = await verifyEs256(token, jwksFor(config.loginJwksUrl), {
    issuer: config.loginIssuer,
    audience,
    nowMs: Date.now()
  })
  const mid = claims?.mid
  return claims?.sub && typeof mid === 'string' && MACHINE_ID.test(mid)
    ? { account: claims.sub, mid }
    : null
}

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text()
  if (text.length > CONNECTOR_LIMITS.maxRequestBytes) {
    throw Object.assign(new Error('too large'), { status: 413 })
  }
  return text ? JSON.parse(text) : undefined
}

class Service {
  readonly config: ServiceConfig
  readonly github: GitHubClient
  private appCache: GitHubAppCredentials | null = null

  constructor(
    readonly env: Env,
    requestUrl: string
  ) {
    this.config = readServiceConfig(env, requestUrl)
    this.github = new GitHubClient({ credentials: () => this.app() })
  }

  get directory() {
    return this.env.DIRECTORY.get(this.env.DIRECTORY.idFromName('global'))
  }

  accountStub(account: string) {
    return this.env.ACCOUNTS.get(this.env.ACCOUNTS.idFromName(account))
  }

  async app(): Promise<GitHubAppCredentials | null> {
    this.appCache ??= appCredentialsFromEnv(this.env) ?? (await this.directory.app())
    return this.appCache
  }

  async context(account: string): Promise<AccountContext> {
    return {
      account,
      publicUrl: this.config.publicUrl,
      slug: (await this.app())?.slug ?? 'octotek-bots'
    }
  }

  /** The app's own bot user, which never starts an automation. */
  async appBotUserId(slug: string, installationId: string): Promise<string> {
    const known = await this.directory.botUserId()
    if (known) {
      return known
    }
    try {
      const user = await this.github.asInstallation<{ id: number }>(
        installationId,
        `/users/${encodeURIComponent(`${slug}[bot]`)}`
      )
      await this.directory.setBotUserId(String(user.id))
      return String(user.id)
    } catch {
      return ''
    }
  }

  async rememberInstallation(installation: GitHubInstallation): Promise<void> {
    if (!installation.account) {
      return
    }
    const id = String(installation.id)
    let repositories: string[] | null = null
    if (installation.repository_selection === 'selected') {
      repositories = await this.github.installationRepositories(id).catch(() => [])
    }
    await this.directory.putInstallation({
      id,
      accountLogin: installation.account.login,
      accountId: String(installation.account.id),
      repositories,
      checkedAt: Date.now()
    })
  }

  /** Adds or drops an installation on every account linked to this GitHub user, as GitHub tells us. */
  async noteInstallation(
    githubUserId: string,
    installationId: string,
    present: boolean
  ): Promise<void> {
    for (const account of await this.directory.accountsOf(githubUserId)) {
      const link = (await this.directory.links(account)).find(
        (entry) => entry.userId === githubUserId
      )
      if (!link) {
        continue
      }
      const others = link.installations.filter((id) => id !== installationId)
      await this.directory.updateLink(account, githubUserId, {
        installations: present ? [...others, installationId] : others
      })
    }
  }

  /** The person's reachable installations, refreshed through their token when stale. */
  async freshLinks(account: string): Promise<GitHubLink[]> {
    const links = await this.directory.links(account)
    for (const link of links) {
      const freshFor = link.installations.length > 0 ? INSTALLS_FRESH_MS : INSTALLS_PENDING_MS
      if (Date.now() - link.checkedAt < freshFor || !link.token) {
        continue
      }
      try {
        let token = link.token
        if (token.expiresAt && token.expiresAt - 60_000 < Date.now() && token.refreshToken) {
          token = await this.github.refreshUserToken(token.refreshToken)
        }
        const installations = await this.github.userInstallations(token.accessToken)
        for (const installation of installations) {
          await this.rememberInstallation(installation)
        }
        link.installations = installations.map((installation) => String(installation.id))
        link.checkedAt = Date.now()
        link.token = token
        await this.directory.updateLink(account, link.userId, {
          installations: link.installations,
          checkedAt: link.checkedAt,
          token
        })
      } catch (error) {
        console.warn(
          '[connector] could not refresh a GitHub link',
          error instanceof Error ? error.message : error
        )
      }
    }
    return links
  }
}

async function connectorRoute(service: Service, request: Request, path: string): Promise<Response> {
  const who = await caller(request, service.config, CONNECTOR_TOKEN_AUDIENCE)
  if (!who) {
    return json(401, { error: 'invalid_token' })
  }
  const stub = service.accountStub(who.account)
  const context = await service.context(who.account)
  const method = request.method
  const body = method === 'GET' || method === 'DELETE' ? undefined : await readBody(request)
  const answer = (result: { status: number; body?: unknown }) => json(result.status, result.body)

  switch (`${method} ${path}`) {
    case 'PUT /v1/connector/hello': {
      const result = (await stub.hello(context, who.mid, body)) as unknown as {
        status: number
        body?: unknown
        installations: string[]
      }
      if (result.status === 200) {
        await service.directory.setAccountInstallations(who.account, result.installations)
      }
      return json(result.status, result.body)
    }
    case 'POST /v1/connector/poll':
      return answer(await stub.poll(context, who.mid, body))
    case 'POST /v1/connector/acks':
      return answer(await stub.acks(context, who.mid, body))
    case 'POST /v1/connector/events':
      return answer(await stub.events(context, who.mid, body))
    case 'POST /v1/connector/replies':
      return answer(await stub.replies(context, who.mid, body))
    case 'POST /v1/connector/actions':
      return answer(await stub.actions(context, body))
    case 'GET /v1/connector/github/state':
      return gitHubState(service, who.account)
    case 'POST /v1/connector/github/connect':
      return startConnect(service, who.account, body)
    case 'POST /v1/connector/github/connect/redeem':
      return redeemConnect(service, who.account, body)
    case 'DELETE /v1/connector/github/link': {
      const userId = new URL(request.url).searchParams.get('userId') ?? undefined
      return (await service.directory.unlink(who.account, userId))
        ? json(204)
        : json(404, { error: 'not_linked' })
    }
    case 'PUT /v1/connector/github/default-bot': {
      const input = body as { v?: number; botId?: string | null; userId?: string } | undefined
      const links = await service.directory.links(who.account)
      const link = input?.userId ? links.find((entry) => entry.userId === input.userId) : links[0]
      if (!link || input?.botId === undefined) {
        return json(input?.botId === undefined ? 400 : 409, {
          error: input?.botId === undefined ? 'invalid_request' : 'not_linked'
        })
      }
      return answer(await stub.setDefaultBot(context, link.userId, input.botId))
    }
    case 'GET /v1/connector/github/users':
      return gitHubUsers(service, new URL(request.url).searchParams.get('q') ?? '')
    case 'GET /v1/connector/links': {
      const links = await service.directory.links(who.account)
      return json(200, {
        links: links.map((link) => ({
          source: 'github',
          workspaceId: 'github.com',
          workspaceName: '',
          userId: link.userId,
          name: link.login,
          linkedAt: link.linkedAt
        }))
      })
    }
  }
  const slackAnswer = await slackRoute(service, who.account, request, path, body)
  if (slackAnswer) {
    return answer(slackAnswer)
  }
  const unlinkOne = /^\/v1\/connector\/links\/github\/github\.com\/(\d+)$/.exec(path)
  if (method === 'DELETE' && unlinkOne) {
    return (await service.directory.unlink(who.account, unlinkOne[1]))
      ? json(204)
      : json(404, { error: 'not_linked' })
  }
  // Linear, Discord, shares, Sign in with Slack and the rest: a bare 404 reads as "not offered" on the desktop.
  return notFound()
}

/** The desktop's Slack routes; null when the path is none of them. */
async function slackRoute(
  service: Service,
  account: string,
  request: Request,
  path: string,
  body: unknown
): Promise<{ status: number; body?: unknown } | null> {
  const method = request.method
  const query = new URL(request.url).searchParams
  const team = query.get('team')
  if (path === '/v1/connector/slack/grants' && method === 'POST') {
    return slack.saveGrant(service, account, body)
  }
  const grant = /^\/v1\/connector\/slack\/grants\/([^/]+)$/.exec(path)
  if (grant && method === 'DELETE') {
    await service.directory.forgetSlackGrant(account, decodeURIComponent(grant[1]!))
    return { status: 204 }
  }
  const bot = /^\/v1\/connector\/bots\/([^/]+)\/(slack|slack\/apps|slack\/members|posts)$/.exec(
    path
  )
  if (!bot) {
    return null
  }
  const botId = decodeURIComponent(bot[1]!)
  switch (`${method} ${bot[2]}`) {
    case 'GET slack':
      return slack.appState(service, account, botId, team)
    case 'DELETE slack':
      return slack.removeApp(service, account, botId, team)
    case 'POST slack/apps':
      return slack.setUpApp(service, account, botId, body)
    case 'GET slack/members':
      return slack.members(service, account, botId, query.get('q') ?? '', team)
    case 'POST posts':
      return slack.post(service, account, botId, body)
  }
  return null
}

async function gitHubState(service: Service, account: string): Promise<Response> {
  const app = await service.app()
  if (!app) {
    return notFound()
  }
  const links = await service.freshLinks(account)
  const stub = service.accountStub(account)
  const context = await service.context(account)
  const ids = [...new Set(links.flatMap((link) => link.installations))]
  const installations = []
  for (const id of ids) {
    const record = await service.directory.installation(id)
    if (record && GITHUB_LOGIN_PATTERN.test(record.accountLogin)) {
      installations.push({
        installationId: id,
        accountLogin: record.accountLogin,
        repositories: record.repositories?.map((fullName) => ({ fullName })) ?? null
      })
    }
  }
  const accounts = await Promise.all(
    links.map(async (link) => ({
      userId: link.userId,
      login: link.login,
      installations: link.installations,
      defaultBotId: await stub.defaultBot(context, link.userId)
    }))
  )
  return json(200, {
    installUrl: `https://github.com/apps/${app.slug}/installations/new`,
    account: accounts[0] ? { userId: accounts[0].userId, login: accounts[0].login } : null,
    accounts,
    installations,
    defaultBotId: accounts[0]?.defaultBotId ?? null
  })
}

async function gitHubUsers(service: Service, query: string): Promise<Response> {
  const login = query.trim().replace(/^@/, '')
  if (!GITHUB_LOGIN_PATTERN.test(login)) {
    return json(200, { members: [], complete: true })
  }
  try {
    const user = await service.github.request<{ id: number; login: string }>(`/users/${login}`, {
      token: ''
    })
    return json(200, { members: [{ id: String(user.id), name: user.login }], complete: true })
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) {
      return json(200, { members: [], complete: true })
    }
    throw error
  }
}

async function startConnect(service: Service, account: string, body: unknown): Promise<Response> {
  const app = await service.app()
  if (!app) {
    return notFound()
  }
  const parsed = ConnectorConnectStartRequestSchema.safeParse(body)
  if (!parsed.success) {
    return json(400, { error: 'invalid_request' })
  }
  const start = parsed.data
  const state = await service.directory.startTrip({
    account,
    source: 'github',
    ...(start.loopbackPort !== undefined
      ? { loopbackPort: start.loopbackPort, loopbackNonce: start.loopbackNonce }
      : {}),
    ...(start.addAccess ? { addAccess: start.addAccess } : {})
  })
  const authorize = new URL('https://github.com/login/oauth/authorize')
  authorize.searchParams.set('client_id', app.clientId)
  authorize.searchParams.set('redirect_uri', `${service.config.publicUrl}/v1/github/callback`)
  authorize.searchParams.set('state', state)
  if (start.switchAccount) {
    authorize.searchParams.set('prompt', 'select_account')
  }
  return json(200, { authorizeUrl: authorize.toString() })
}

async function redeemConnect(service: Service, account: string, body: unknown): Promise<Response> {
  const parsed = ConnectorConnectRedeemRequestSchema.safeParse(body)
  if (!parsed.success) {
    return json(400, { error: 'invalid_request' })
  }
  const redeemed = await service.directory.redeem(account, parsed.data.result)
  return redeemed.ok ? json(200, redeemed.result.redeem) : json(409, { error: redeemed.error })
}

/** GitHub's return from sign-in (and from installing, which signs in too). */
async function gitHubCallback(service: Service, url: URL): Promise<Response> {
  const state = url.searchParams.get('state') ?? ''
  const code = url.searchParams.get('code')
  const trip = state ? await service.directory.trip(state) : null
  if (!trip) {
    const setupAction = url.searchParams.get('setup_action')
    if (
      setupAction === 'install' ||
      setupAction === 'update' ||
      url.searchParams.get('installation_id')
    ) {
      // Installed from a plain install link (no connect trip): note it for whoever installed it.
      if (code) {
        await refreshInstaller(service, code).catch((error) =>
          console.warn('[connector] install return', error instanceof Error ? error.message : error)
        )
      }
      return messagePage(
        'OctoTEK Bots is installed',
        `You can close this tab and go back to ${PRODUCT_NAME}. It picks up the new repositories in a few seconds.`
      )
    }
    if (setupAction === 'request') {
      return messagePage(
        'Install requested',
        `An owner of that account needs to approve OctoTEK Bots. ${PRODUCT_NAME} picks it up once they do.`
      )
    }
    return messagePage(
      'This link has expired',
      `Start connecting GitHub again from ${PRODUCT_NAME}. If you just installed the app, it is installed; ${PRODUCT_NAME} will see it.`
    )
  }
  if (!code) {
    await service.directory.endTrip(state)
    return messagePage(
      'GitHub was not connected',
      `The sign-in was cancelled. You can try again from ${PRODUCT_NAME}.`
    )
  }
  const app = await service.app()
  const token = await service.github.exchangeUserCode(
    code,
    `${service.config.publicUrl}/v1/github/callback`
  )
  const user = await service.github.userOf(token.accessToken)
  const installations = await service.github.userInstallations(token.accessToken)
  for (const installation of installations) {
    await service.rememberInstallation(installation)
  }
  const setupAction = url.searchParams.get('setup_action')
  const wanted = trip.addAccess?.workspace?.toLowerCase()
  const reached = installations.some(
    (installation) => !wanted || installation.account?.login.toLowerCase() === wanted
  )
  if (trip.addAccess && !reached && !setupAction && app) {
    // Signed in; now on to installing the app where they work, keeping the same trip.
    const install = new URL(`https://github.com/apps/${app.slug}/installations/new`)
    install.searchParams.set('state', state)
    return Response.redirect(install.toString(), 302)
  }
  const install: ConnectorConnectRedeem['install'] =
    setupAction === 'request'
      ? 'requested'
      : reached && installations.length > 0
        ? 'installed'
        : 'none'
  const link: GitHubLink = {
    userId: String(user.id),
    login: user.login,
    name: user.name ?? '',
    linkedAt: Date.now(),
    installations: installations.map((installation) => String(installation.id)),
    checkedAt: Date.now(),
    token
  }
  const result = await service.directory.putResult({
    account: trip.account,
    link,
    redeem: {
      identity: {
        userId: link.userId,
        name: user.name ?? user.login,
        handle: user.login,
        ...(user.email ? { email: user.email } : {})
      },
      install
    }
  })
  await service.directory.endTrip(state)
  if (trip.loopbackPort && trip.loopbackNonce) {
    const done = new URL(`http://127.0.0.1:${trip.loopbackPort}${CONNECTOR_CONNECT_LOOPBACK_PATH}`)
    done.searchParams.set('r', result)
    done.searchParams.set('n', trip.loopbackNonce)
    return Response.redirect(done.toString(), 302)
  }
  return openAppPage(`orca://github/link?t=${encodeURIComponent(result)}`)
}

/** After a plain install: refresh the installer's links with what their token now reaches. */
async function refreshInstaller(service: Service, code: string): Promise<void> {
  const token = await service.github.exchangeUserCode(
    code,
    `${service.config.publicUrl}/v1/github/callback`
  )
  const user = await service.github.userOf(token.accessToken)
  const installations = await service.github.userInstallations(token.accessToken)
  for (const installation of installations) {
    await service.rememberInstallation(installation)
  }
  const ids = installations.map((installation) => String(installation.id))
  for (const account of await service.directory.accountsOf(String(user.id))) {
    await service.directory.updateLink(account, String(user.id), {
      installations: ids,
      checkedAt: Date.now(),
      token
    })
  }
}

async function appCreated(service: Service, url: URL): Promise<Response> {
  const code = url.searchParams.get('code')
  if (!code) {
    return messagePage('Nothing to set up', 'GitHub sent no app back.')
  }
  const created = await service.github.convertManifest(code)
  if (created.ownerLogin.toLowerCase() !== service.config.appOwner.toLowerCase()) {
    return messagePage(
      'Not saved',
      `Only an app owned by ${service.config.appOwner} can be ${PRODUCT_NAME}'s GitHub App.`
    )
  }
  const saved = await service.directory.saveApp(created)
  return saved
    ? messagePage(
        `The ${PRODUCT_NAME} GitHub App is ready`,
        `It is called ${created.slug}. You can close this tab.`
      )
    : messagePage(
        'Already set up',
        `${PRODUCT_NAME} already has its GitHub App, so this one was not saved. You can delete it on GitHub.`
      )
}

async function webhook(service: Service, request: Request): Promise<Response> {
  const app = await service.app()
  if (!app) {
    return json(503, { error: 'github_app_not_set_up' })
  }
  const body = await request.text()
  if (
    !(await verifyGitHubSignature(
      app.webhookSecret,
      body,
      request.headers.get('x-hub-signature-256')
    ))
  ) {
    return json(401, { error: 'bad_signature' })
  }
  const guid = request.headers.get('x-github-delivery') ?? ''
  const name = request.headers.get('x-github-event') ?? ''
  if (!guid || !(await service.directory.firstSight(guid))) {
    return json(202, { ok: true })
  }
  const payload = JSON.parse(body) as Record<string, any>
  if (name === 'installation' || name === 'installation_repositories') {
    const installation = payload.installation as GitHubInstallation | undefined
    const senderId = payload.sender?.id ? String(payload.sender.id) : ''
    if (installation && payload.action === 'deleted') {
      await service.directory.deleteInstallation(String(installation.id))
      if (senderId) {
        await service.noteInstallation(senderId, String(installation.id), false)
      }
    } else if (installation) {
      await service.rememberInstallation(installation)
      if (senderId && name === 'installation' && payload.action === 'created') {
        await service.noteInstallation(senderId, String(installation.id), true)
      }
    }
    return json(202, { ok: true })
  }
  const read = readWebhook(name, guid, payload, app.slug, Date.now())
  if (!read.installationId) {
    return json(202, { ok: true })
  }
  const owners = async (account: string) =>
    (await service.directory.links(account)).map((link) => link.userId)

  if (read.mention) {
    const candidates = [
      ...(await service.directory.accountsOf(read.mention.comment.authorId)),
      ...(await service.directory.accountsIn(read.installationId))
    ]
    let routed = false
    for (const account of [...new Set(candidates)]) {
      const outcome = await service
        .accountStub(account)
        .mention(await service.context(account), read.mention, await owners(account))
      if (outcome.status === 'routed') {
        routed = true
        break
      }
    }
    if (!routed) {
      const named = read.mention.handle ? ` named ${read.mention.handle}` : ''
      await service.github
        .asInstallation(
          read.mention.thread.installationId,
          `/repos/${read.mention.thread.repoFullName}/issues/${read.mention.thread.number}/comments`,
          {
            method: 'POST',
            body: {
              body: `@${read.mention.comment.authorLogin} I couldn't find an ${PRODUCT_NAME} colleague${named} that you can ask here. Name one after the mention (\`@${app.slug} <colleague> …\`), or turn GitHub on for a colleague in ${PRODUCT_NAME} and connect your GitHub account there.`
            }
          }
        )
        .catch(() => undefined)
    } else {
      await service.github
        .asInstallation(
          read.mention.thread.installationId,
          read.mention.comment.kind === 'review'
            ? `/repos/${read.mention.thread.repoFullName}/pulls/comments/${read.mention.comment.id}/reactions`
            : `/repos/${read.mention.thread.repoFullName}/issues/comments/${read.mention.comment.id}/reactions`,
          { method: 'POST', body: { content: 'eyes' } }
        )
        .catch(() => undefined)
    }
  }

  if (read.events.length > 0) {
    const botUserId = await service.appBotUserId(app.slug, read.installationId)
    for (const account of await service.directory.accountsIn(read.installationId)) {
      const stub = service.accountStub(account)
      const context = await service.context(account)
      const accountOwners = await owners(account)
      for (const event of read.events) {
        await stub.githubEvent(context, event, accountOwners, botUserId)
      }
    }
  }

  if (read.prEvent) {
    const event = { ...read.prEvent.event }
    let authorId = read.prEvent.authorId
    if (!authorId || !event.headRef || !event.headSha) {
      const pr = await service.github
        .asInstallation<{
          user: { id: number }
          head: { ref: string; sha: string; repo: { id: number } | null }
          base: { repo: { id: number } }
        }>(read.installationId, `/repos/${event.repo.fullName}/pulls/${event.number}`)
        .catch(() => null)
      if (pr && pr.head.repo?.id === pr.base.repo.id) {
        authorId = String(pr.user.id)
        event.headRef ??= pr.head.ref
        event.headSha ??= pr.head.sha
        if (
          event.actor &&
          !event.fromAuthor &&
          event.type !== 'check_failed' &&
          event.type !== 'check_passed'
        ) {
          event.fromAuthor = String(payload.sender?.id) === authorId ? true : undefined
        }
      } else {
        authorId = ''
      }
    }
    const parsed = PrEventSchema.safeParse(JSON.parse(JSON.stringify(event)))
    if (authorId && parsed.success) {
      for (const account of await service.directory.accountsOf(authorId)) {
        await service
          .accountStub(account)
          .prEvent(await service.context(account), parsed.data, read.installationId)
      }
    }
  }
  return json(202, { ok: true })
}

async function wakeSocket(service: Service, request: Request): Promise<Response> {
  if (request.headers.get('upgrade') !== 'websocket') {
    return json(426, { error: 'upgrade_required' })
  }
  const who = await caller(request, service.config, CONNECTOR_WAKE_TOKEN_AUDIENCE)
  if (!who) {
    return json(401, { error: 'invalid_token' })
  }
  const forwarded = new Request(request.url, { headers: request.headers })
  forwarded.headers.set('x-connector-mid', who.mid)
  return service.accountStub(who.account).fetch(forwarded)
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const service = new Service(env, request.url)
    try {
      if (url.pathname === '/v1/health') {
        return json(200, { ok: true, github: (await service.app()) !== null, slack: true })
      }
      if (url.pathname === CONNECTOR_WAKE_PATH) {
        return wakeSocket(service, request)
      }
      if (url.pathname.startsWith('/v1/connector/')) {
        return await connectorRoute(service, request, url.pathname)
      }
      const slackEvents = /^\/v1\/slack\/events\/([A-Z0-9]+)$/.exec(url.pathname)
      if (slackEvents && request.method === 'POST') {
        return await slack.events(service, request, slackEvents[1]!, (work) => ctx.waitUntil(work))
      }
      if (url.pathname === '/v1/slack/oauth' && request.method === 'GET') {
        return await slack.oauthReturn(service, url)
      }
      if (url.pathname === '/v1/github/webhook' && request.method === 'POST') {
        return await webhook(service, request)
      }
      if (url.pathname === '/v1/github/callback' && request.method === 'GET') {
        return await gitHubCallback(service, url)
      }
      if (url.pathname === '/v1/github/app/setup' && request.method === 'GET') {
        return (await service.app())
          ? messagePage('Already set up', `${PRODUCT_NAME} already has its GitHub App.`)
          : appSetupPage(service.config.publicUrl, service.config.appOwner)
      }
      if (url.pathname === '/v1/github/app/created' && request.method === 'GET') {
        return await appCreated(service, url)
      }
      return notFound()
    } catch (error) {
      const status = (error as { status?: number }).status
      if (status === 413) {
        return json(413, { error: 'request_too_large' })
      }
      if (error instanceof SyntaxError) {
        return json(400, { error: 'invalid_json' })
      }
      console.error(
        '[connector] request failed',
        url.pathname,
        error instanceof Error ? error.message : error
      )
      return json(500, { error: 'internal' })
    }
  }
} satisfies ExportedHandler<Env>
