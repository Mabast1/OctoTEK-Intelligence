import { PRODUCT_NAME } from './product-name'
// Slack's routes: the desktop's config grants and per-colleague apps, the install return, and the
// events Slack sends each colleague's app.
import {
  ConnectorBotPostRequestSchema,
  ConnectorBotSlackAppRequestSchema,
  ConnectorSlackGrantRequestSchema,
  type ConnectorBotSlackState,
  type ConnectorContextItem
} from '@orca-cloud/connector-contract'
import type { AccountContext, AccountObject } from './account-object'
import type { SlackMessageInput } from './account'
import type { DirectoryObject } from './directory-object'
import type { ServiceConfig } from './env'
import { messagePage } from './pages'
import {
  plainSlackText,
  rotateGrant,
  SLACK_BOT_SCOPES,
  slackCall,
  SlackError,
  slackManifest,
  splitForSlack,
  verifySlackSignature,
  withoutMention
} from './slack'
import { SLACK_AUTHORIZE_TTL_MS, type SlackApp } from './slack-store'

// Raise it when the manifest gains scopes or events: installed apps then show "update needed".
export const SLACK_MANIFEST_VERSION = 1
// The most earlier thread messages a first turn reads.
const CONTEXT_MESSAGES = 30
const MEMBER_PAGES = 5

export type SlackService = {
  config: ServiceConfig
  directory: DurableObjectStub<DirectoryObject>
  accountStub(account: string): DurableObjectStub<AccountObject>
  context(account: string): Promise<AccountContext>
}

type Answer = { status: number; body?: unknown }

const oauthRedirect = (service: SlackService) => `${service.config.publicUrl}/v1/slack/oauth`
const eventsUrl = (service: SlackService, appId: string) =>
  `${service.config.publicUrl}/v1/slack/events/${appId}`

function slackRefused(error: unknown): Answer {
  if (error instanceof SlackError) {
    console.warn(
      '[connector] slack refused',
      error.method,
      error.code,
      JSON.stringify(error.detail)
    )
    if (error.code === 'invalid_auth' || error.code === 'token_expired') {
      return { status: 409, body: { error: 'grant_expired' } }
    }
    return { status: 502, body: { error: 'slack_refused', message: `Slack said ${error.code}.` } }
  }
  throw error
}

/** POST slack/grants: spends the pasted refresh token at once and keeps only its rotation. */
export async function saveGrant(
  service: SlackService,
  account: string,
  body: unknown
): Promise<Answer> {
  const parsed = ConnectorSlackGrantRequestSchema.safeParse(body)
  if (!parsed.success) {
    return { status: 400, body: { error: 'invalid_request' } }
  }
  try {
    const grant = await rotateGrant(parsed.data.refreshToken)
    await service.directory.putSlackGrant(account, grant)
    return { status: 200, body: { teamId: grant.teamId } }
  } catch (error) {
    if (error instanceof SlackError) {
      return { status: 409, body: { error: 'grant_expired' } }
    }
    throw error
  }
}

function authorizeUrl(service: SlackService, app: SlackApp, state: string): string {
  const url = new URL('https://slack.com/oauth/v2/authorize')
  url.searchParams.set('client_id', app.clientId)
  url.searchParams.set('scope', SLACK_BOT_SCOPES.join(','))
  url.searchParams.set('redirect_uri', oauthRedirect(service))
  url.searchParams.set('team', app.teamId)
  url.searchParams.set('state', state)
  return url.toString()
}

/** POST bots/<id>/slack/apps: makes the colleague's app (or finishes or updates it) and its install link. */
export async function setUpApp(
  service: SlackService,
  account: string,
  botId: string,
  body: unknown
): Promise<Answer> {
  const parsed = ConnectorBotSlackAppRequestSchema.safeParse(body)
  if (!parsed.success) {
    return { status: 400, body: { error: 'invalid_request' } }
  }
  const { teamId } = parsed.data
  const bot = await service.accountStub(account).slackBot(await service.context(account), botId)
  if (!bot) {
    return { status: 404, body: { error: 'unknown_bot' } }
  }
  const grant = await service.directory.slackGrantToken(account, teamId)
  if (!grant) {
    return { status: 409, body: { error: 'grant_expired' } }
  }
  const others = await service.directory.slackAppsOf(account, botId)
  if (others.some((app) => app.teamId !== teamId && app.install && !app.removed)) {
    // This cloud keeps one workspace per colleague (it doesn't list slack.teams).
    return { status: 409, body: { error: 'wrong_workspace' } }
  }
  try {
    let app = (await service.directory.slackAppsOf(account, botId, teamId)).at(-1) ?? null
    if (app) {
      try {
        await slackCall(
          'apps.manifest.update',
          {
            app_id: app.appId,
            manifest: JSON.stringify(
              slackManifest({
                name: bot.name,
                oauthRedirectUrl: oauthRedirect(service),
                eventsUrl: eventsUrl(service, app.appId)
              })
            )
          },
          grant.accessToken
        )
        app = await service.directory.updateSlackApp(app.appId, {
          eventsOn: true,
          manifestVersion: SLACK_MANIFEST_VERSION,
          removed: false,
          botName: bot.name,
          ownerUserId: grant.userId,
          oauthFailure: undefined
        })
      } catch (error) {
        // Deleted in Slack, or made with another person's token: make a new one.
        if (!(error instanceof SlackError) || error.code === 'invalid_auth') {
          throw error
        }
        console.warn('[connector] slack app update failed, making a new one', error.code)
        app = null
      }
    }
    if (!app) {
      const created = await slackCall<{
        app_id: string
        credentials: { client_id: string; client_secret: string; signing_secret: string }
      }>(
        'apps.manifest.create',
        {
          manifest: JSON.stringify(
            slackManifest({ name: bot.name, oauthRedirectUrl: oauthRedirect(service) })
          )
        },
        grant.accessToken
      )
      app = {
        appId: created.app_id,
        account,
        botId,
        botName: bot.name,
        teamId,
        ownerUserId: grant.userId,
        clientId: created.credentials.client_id,
        clientSecret: created.credentials.client_secret,
        signingSecret: created.credentials.signing_secret,
        eventsOn: false,
        manifestVersion: SLACK_MANIFEST_VERSION,
        createdAt: Date.now()
      }
      await service.directory.putSlackApp(app)
      // Events go on once the secrets are kept, so Slack's URL check can be answered.
      await slackCall(
        'apps.manifest.update',
        {
          app_id: app.appId,
          manifest: JSON.stringify(
            slackManifest({
              name: bot.name,
              oauthRedirectUrl: oauthRedirect(service),
              eventsUrl: eventsUrl(service, app.appId)
            })
          )
        },
        grant.accessToken
      )
      app = (await service.directory.updateSlackApp(app.appId, { eventsOn: true }))!
    }
    const state = await service.directory.startSlackOAuth(app!.appId)
    return {
      status: 200,
      body: {
        appId: app!.appId,
        authorizeUrl: authorizeUrl(service, app!, state),
        expiresAt: Date.now() + SLACK_AUTHORIZE_TTL_MS
      }
    }
  } catch (error) {
    return slackRefused(error)
  }
}

/** GET bots/<id>/slack: the colleague's Slack in the named workspace, or in its first. */
export async function appState(
  service: SlackService,
  account: string,
  botId: string,
  teamId: string | null
): Promise<Answer> {
  const apps = (await service.directory.slackAppsOf(account, botId, teamId ?? undefined)).filter(
    (app) => !app.removed
  )
  const app = apps.find((entry) => entry.install) ?? apps.at(-1)
  if (!app) {
    return { status: 200, body: { state: 'not_created' } satisfies ConnectorBotSlackState }
  }
  const failure = app.oauthFailure ? { oauthFailure: app.oauthFailure } : {}
  if (app.install) {
    return {
      status: 200,
      body: {
        state: 'installed',
        teamId: app.teamId,
        appId: app.appId,
        botUserId: app.install.botUserId,
        installerUserId: app.install.installerUserId,
        ...(app.install.teamName ? { teamName: app.install.teamName } : {}),
        ...(app.install.installerName ? { installerName: app.install.installerName } : {}),
        ...(app.manifestVersion < SLACK_MANIFEST_VERSION ? { updateNeeded: true as const } : {})
      } satisfies ConnectorBotSlackState
    }
  }
  if (!app.eventsOn) {
    const grant = await service.directory.slackGrantToken(account, app.teamId)
    return {
      status: 200,
      body: { state: grant ? 'uncertain' : 'grant_expired', teamId: app.teamId, ...failure }
    }
  }
  return {
    status: 200,
    body: { state: 'created', teamId: app.teamId, appId: app.appId, ...failure }
  }
}

/** DELETE bots/<id>/slack: no new work from Slack; the app itself stays there. */
export async function removeApp(
  service: SlackService,
  account: string,
  botId: string,
  teamId: string | null
): Promise<Answer> {
  for (const app of await service.directory.slackAppsOf(account, botId, teamId ?? undefined)) {
    await service.directory.updateSlackApp(app.appId, { removed: true })
  }
  return { status: 204 }
}

async function installedApp(
  service: SlackService,
  account: string,
  botId: string,
  teamId: string | null
): Promise<SlackApp | null> {
  const apps = await service.directory.slackAppsOf(account, botId, teamId ?? undefined)
  return apps.find((app) => app.install && !app.removed) ?? null
}

type SlackUser = {
  id: string
  name: string
  deleted?: boolean
  is_bot?: boolean
  is_restricted?: boolean
  is_ultra_restricted?: boolean
  profile?: { display_name?: string; real_name?: string; image_72?: string }
}

const nameOf = (user: SlackUser) =>
  user.profile?.display_name || user.profile?.real_name || user.name

/** GET bots/<id>/slack/members?q=: the workspace's full members and other apps, by name. */
export async function members(
  service: SlackService,
  account: string,
  botId: string,
  query: string,
  teamId: string | null
): Promise<Answer> {
  const app = await installedApp(service, account, botId, teamId)
  if (!app?.install) {
    return { status: 409, body: { error: 'not_installed' } }
  }
  const wanted = query.trim().toLowerCase()
  const found: { id: string; name: string; avatarUrl?: string; app?: true }[] = []
  let cursor: string | undefined
  let pages = 0
  try {
    do {
      const page = await slackCall<{
        members: SlackUser[]
        response_metadata?: { next_cursor?: string }
      }>('users.list', { limit: 200, cursor }, app.install.botToken)
      for (const user of page.members) {
        if (
          user.deleted ||
          user.id === 'USLACKBOT' ||
          user.id === app.install.botUserId ||
          user.is_restricted ||
          user.is_ultra_restricted
        ) {
          continue
        }
        const name = nameOf(user)
        const haystack = `${name} ${user.name} ${user.profile?.real_name ?? ''}`.toLowerCase()
        if (wanted && !haystack.includes(wanted)) {
          continue
        }
        found.push({
          id: user.id,
          name: user.is_bot ? `${name} (app)` : name,
          ...(user.profile?.image_72 ? { avatarUrl: user.profile.image_72 } : {}),
          ...(user.is_bot ? { app: true as const } : {})
        })
      }
      cursor = page.response_metadata?.next_cursor || undefined
      pages += 1
    } while (cursor && pages < MEMBER_PAGES)
  } catch (error) {
    return slackRefused(error)
  }
  return { status: 200, body: { members: found.slice(0, 100), complete: !cursor } }
}

/** POST bots/<id>/posts: the colleague posts in a channel on its own (an automation's result). */
export async function post(
  service: SlackService,
  account: string,
  botId: string,
  body: unknown
): Promise<Answer> {
  const parsed = ConnectorBotPostRequestSchema.safeParse(body)
  if (!parsed.success) {
    return { status: 400, body: { error: 'invalid_request' } }
  }
  const request = parsed.data
  const app = await installedApp(service, account, botId, request.teamId ?? null)
  if (!app?.install) {
    return { status: 409, body: { error: 'not_installed' } }
  }
  const done = await service.accountStub(account).claimOnce(`bot-post:${request.postId}`)
  if (done) {
    return { status: 204 }
  }
  try {
    let ts = ''
    for (const part of splitForSlack(request.text)) {
      ts = (
        await slackCall<{ ts: string }>(
          'chat.postMessage',
          { channel: request.channelId, markdown_text: part, unfurl_links: false },
          app.install.botToken
        )
      ).ts
    }
    const messageId = `${request.channelId}:${ts}`
    await service.accountStub(account).markOnce(`bot-post:${request.postId}`, messageId)
    return { status: 204 }
  } catch (error) {
    return slackRefused(error)
  }
}

/** GET /v1/slack/oauth: Slack's return from installing a colleague's app. */
export async function oauthReturn(service: SlackService, url: URL): Promise<Response> {
  const appId = await service.directory.endSlackOAuth(url.searchParams.get('state') ?? '')
  if (!appId) {
    return messagePage(
      'This link has expired',
      `Start setting up Slack for this colleague again from ${PRODUCT_NAME}.`
    )
  }
  const app = await service.directory.slackApp(appId)
  const code = url.searchParams.get('code')
  if (!app || !code) {
    return messagePage(
      'Slack was not connected',
      `The install was cancelled. You can try again from ${PRODUCT_NAME}.`
    )
  }
  const access = await slackCall<{
    access_token: string
    bot_user_id: string
    team: { id: string; name?: string }
    authed_user: { id: string }
  }>('oauth.v2.access', {
    client_id: app.clientId,
    client_secret: app.clientSecret,
    code,
    redirect_uri: oauthRedirect(service)
  })
  if (access.authed_user.id !== app.ownerUserId) {
    await service.directory.updateSlackApp(appId, { oauthFailure: 'other_user' })
    return messagePage(
      'Installed by someone else',
      `Only the Slack user who connected this workspace in ${PRODUCT_NAME} can install its colleagues. Ask them to finish the install.`
    )
  }
  const installer = await slackCall<{ user: SlackUser }>(
    'users.info',
    { user: access.authed_user.id },
    access.access_token
  ).catch(() => null)
  await service.directory.updateSlackApp(appId, {
    oauthFailure: undefined,
    removed: false,
    install: {
      botToken: access.access_token,
      botUserId: access.bot_user_id,
      installerUserId: access.authed_user.id,
      ...(access.team.name ? { teamName: access.team.name } : {}),
      ...(installer ? { installerName: nameOf(installer.user) } : {}),
      installedAt: Date.now()
    }
  })
  return messagePage(
    `${app.botName} is in Slack`,
    `You can close this tab and go back to ${PRODUCT_NAME}. Mention it in a channel or send it a direct message.`
  )
}

type SlackEvent = {
  type: string
  subtype?: string
  user?: string
  bot_id?: string
  text?: string
  ts: string
  thread_ts?: string
  channel: string
  channel_type?: 'im' | 'mpim' | 'channel' | 'group'
}

/** POST /v1/slack/events/<app id>: checks Slack's signature, answers at once, works after. */
export async function events(
  service: SlackService,
  request: Request,
  appId: string,
  waitUntil: (work: Promise<unknown>) => void
): Promise<Response> {
  const app = await service.directory.slackApp(appId)
  if (!app) {
    return new Response(null, { status: 404 })
  }
  const body = await request.text()
  if (
    !(await verifySlackSignature(
      app.signingSecret,
      body,
      request.headers.get('x-slack-request-timestamp'),
      request.headers.get('x-slack-signature')
    ))
  ) {
    return new Response(null, { status: 401 })
  }
  const payload = JSON.parse(body) as {
    type: string
    challenge?: string
    event_id?: string
    event?: SlackEvent
  }
  if (payload.type === 'url_verification') {
    return new Response(JSON.stringify({ challenge: payload.challenge }), {
      headers: { 'content-type': 'application/json' }
    })
  }
  if (
    payload.type !== 'event_callback' ||
    !payload.event ||
    !payload.event_id ||
    !(await service.directory.firstSight(`slack:${payload.event_id}`))
  ) {
    return new Response(null, { status: 200 })
  }
  waitUntil(
    handleEvent(service, app, payload.event).catch((error) =>
      console.warn('[connector] slack event failed', error instanceof Error ? error.message : error)
    )
  )
  return new Response(null, { status: 200 })
}

function channelTypeOf(event: SlackEvent): SlackMessageInput['channelType'] {
  if (event.channel_type) {
    return event.channel_type
  }
  return event.channel.startsWith('D') ? 'im' : event.channel.startsWith('G') ? 'group' : 'channel'
}

async function handleEvent(service: SlackService, app: SlackApp, event: SlackEvent): Promise<void> {
  const install = app.install
  if (!install || app.removed || !event.user || event.bot_id || event.user === install.botUserId) {
    return
  }
  if (event.subtype && event.subtype !== 'file_share' && event.subtype !== 'thread_broadcast') {
    return
  }
  const channelType = channelTypeOf(event)
  const mentionsBot = (event.text ?? '').includes(`<@${install.botUserId}>`)
  let mentioned: boolean
  if (event.type === 'app_mention') {
    mentioned = true
  } else if (event.type === 'message') {
    // A mention outside a DM comes again as app_mention; take it from there.
    if (mentionsBot && channelType !== 'im') {
      return
    }
    mentioned = channelType === 'im'
  } else {
    return
  }
  const token = install.botToken
  const user = await slackCall<{ user: SlackUser }>('users.info', { user: event.user }, token)
    .then((answer) => answer.user)
    .catch(() => null)
  const context: ConnectorContextItem[] = []
  if (event.thread_ts && mentioned) {
    const thread = await slackCall<{ messages: SlackEvent[] }>(
      'conversations.replies',
      { channel: event.channel, ts: event.thread_ts, limit: CONTEXT_MESSAGES + 1 },
      token
    ).catch(() => null)
    for (const message of thread?.messages ?? []) {
      if (message.ts === event.ts || !message.text) {
        continue
      }
      context.push(
        message.bot_id || !message.user
          ? { kind: 'bot', text: plainSlackText(message.text).slice(0, 4000) }
          : {
              kind: 'earlier',
              userId: message.user,
              text: plainSlackText(message.text).slice(0, 4000)
            }
      )
    }
    if (!thread) {
      context.push({ kind: 'unreadable' })
    }
  }
  const permalink = await slackCall<{ permalink: string }>(
    'chat.getPermalink',
    { channel: event.channel, message_ts: event.ts },
    token
  )
    .then((answer) => answer.permalink)
    .catch(() => undefined)
  const input: SlackMessageInput = {
    appId: app.appId,
    botId: app.botId,
    teamId: app.teamId,
    installerUserId: install.installerUserId,
    channelId: event.channel,
    channelType,
    ts: event.ts,
    ...(event.thread_ts ? { threadTs: event.thread_ts } : {}),
    userId: event.user,
    ...(user ? { userName: nameOf(user) } : {}),
    ...(user?.profile?.image_72 ? { avatarUrl: user.profile.image_72 } : {}),
    text: plainSlackText(withoutMention(event.text ?? '', install.botUserId)),
    mentioned,
    ...(permalink ? { url: permalink } : {}),
    context
  }
  const outcome = await service
    .accountStub(app.account)
    .slackMessage(await service.context(app.account), input)
  const threadTs = event.thread_ts ?? (channelType === 'im' ? undefined : event.ts)
  if (outcome.status === 'routed') {
    await slackCall(
      'reactions.add',
      { channel: event.channel, timestamp: event.ts, name: 'eyes' },
      token
    ).catch(() => undefined)
  } else if (outcome.status === 'not_allowed') {
    await slackCall(
      'chat.postEphemeral',
      {
        channel: event.channel,
        user: event.user,
        thread_ts: threadTs,
        text: `Only people ${install.installerName ?? 'its owner'} added can ask ${app.botName}. Ask them to add you to its Who can ask list in ${PRODUCT_NAME}.`
      },
      token
    ).catch(() => undefined)
  } else if (outcome.status === 'no_bot' && mentioned) {
    await slackCall(
      'chat.postEphemeral',
      {
        channel: event.channel,
        user: event.user,
        thread_ts: threadTs,
        text: `${app.botName} isn't online right now: the computer that runs it is off or signed out of ${PRODUCT_NAME}.`
      },
      token
    ).catch(() => undefined)
  }
}
