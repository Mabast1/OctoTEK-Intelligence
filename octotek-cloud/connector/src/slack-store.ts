// What the connector keeps about Slack, in the global directory: each account's config grants per
// workspace, each colleague's Slack app (its secrets and install), and install links in flight.
import { randomCode } from './crypto'
import type { Kv } from './kv'
import { grantIsStale, rotateGrant, type SlackFetch, type SlackGrant } from './slack'

// Slack's own life for an install link from apps.manifest.create.
export const SLACK_AUTHORIZE_TTL_MS = 30 * 60_000

export type SlackInstall = {
  botToken: string
  botUserId: string
  installerUserId: string
  teamName?: string
  installerName?: string
  installedAt: number
}

export type SlackApp = {
  appId: string
  account: string
  botId: string
  botName: string
  teamId: string
  /** The grant's Slack user, the one person whose install approval counts. */
  ownerUserId: string
  clientId: string
  clientSecret: string
  signingSecret: string
  /** The app's event subscription is on (set by a manifest update after creation). */
  eventsOn: boolean
  /** The manifest's version this app was last set up with. */
  manifestVersion: number
  createdAt: number
  oauthFailure?: 'other_user'
  install?: SlackInstall
  /** The owner removed it from the colleague: no new work, kept for its secrets. */
  removed?: boolean
}

type OAuthTrip = { appId: string; createdAt: number }

export class SlackStore {
  private readonly rotating = new Map<string, Promise<SlackGrant | null>>()

  constructor(
    private readonly kv: Kv,
    private readonly now: () => number = Date.now,
    private readonly fetcher?: SlackFetch
  ) {}

  async putGrant(account: string, grant: SlackGrant): Promise<void> {
    await this.kv.put(`sg:${account}:${grant.teamId}`, grant)
  }

  async grants(account: string): Promise<SlackGrant[]> {
    return [...(await this.kv.list<SlackGrant>({ prefix: `sg:${account}:` })).values()]
  }

  async forgetGrant(account: string, teamId: string): Promise<boolean> {
    return this.kv.delete(`sg:${account}:${teamId}`)
  }

  /** A working config access token for the workspace, rotated when stale; null when Slack refuses. */
  async grantToken(account: string, teamId: string): Promise<SlackGrant | null> {
    const key = `sg:${account}:${teamId}`
    const grant = await this.kv.get<SlackGrant>(key)
    if (!grant) {
      return null
    }
    if (!grantIsStale(grant, this.now())) {
      return grant
    }
    // One rotation at a time: a refresh token works once.
    const running = this.rotating.get(key)
    if (running) {
      return running
    }
    const rotation = (async () => {
      try {
        const fresh = await rotateGrant(grant.refreshToken, this.fetcher)
        await this.kv.put(key, { ...fresh, savedAt: grant.savedAt })
        return fresh
      } catch {
        await this.kv.delete(key)
        return null
      } finally {
        this.rotating.delete(key)
      }
    })()
    this.rotating.set(key, rotation)
    return rotation
  }

  async app(appId: string): Promise<SlackApp | null> {
    return (await this.kv.get<SlackApp>(`sa:${appId}`)) ?? null
  }

  async putApp(app: SlackApp): Promise<void> {
    await this.kv.put(`sa:${app.appId}`, app)
    await this.kv.put(`sb:${app.account}:${app.botId}:${app.teamId}`, app.appId)
  }

  async updateApp(appId: string, change: Partial<SlackApp>): Promise<SlackApp | null> {
    const app = await this.app(appId)
    if (!app) {
      return null
    }
    const next = { ...app, ...change, appId }
    await this.kv.put(`sa:${appId}`, next)
    return next
  }

  /** The colleague's apps, oldest first; with a team, only that workspace's. */
  async appsOf(account: string, botId: string, teamId?: string): Promise<SlackApp[]> {
    const prefix = `sb:${account}:${botId}:${teamId ?? ''}`
    const apps: SlackApp[] = []
    for (const appId of (await this.kv.list<string>({ prefix })).values()) {
      const app = await this.app(appId)
      if (app && (teamId === undefined || app.teamId === teamId)) {
        apps.push(app)
      }
    }
    return apps.sort((a, b) => a.createdAt - b.createdAt)
  }

  /** Every installed, kept app of the account, for routing replies. */
  async installedApps(account: string): Promise<SlackApp[]> {
    const apps: SlackApp[] = []
    for (const appId of (await this.kv.list<string>({ prefix: `sb:${account}:` })).values()) {
      const app = await this.app(appId)
      if (app?.install && !app.removed) {
        apps.push(app)
      }
    }
    return apps
  }

  /** A new install link's state; the app's earlier ones stop counting. */
  async startOAuth(appId: string): Promise<string> {
    const earlier = await this.kv.get<string>(`so-of:${appId}`)
    if (earlier) {
      await this.kv.delete(`so:${earlier}`)
    }
    const state = randomCode()
    await this.kv.put(`so:${state}`, { appId, createdAt: this.now() } satisfies OAuthTrip)
    await this.kv.put(`so-of:${appId}`, state)
    return state
  }

  /** Spends an install link's state: its app, once, within Slack's 30 minutes. */
  async endOAuth(state: string): Promise<string | null> {
    const trip = await this.kv.get<OAuthTrip>(`so:${state}`)
    await this.kv.delete(`so:${state}`)
    if (!trip || this.now() - trip.createdAt > SLACK_AUTHORIZE_TTL_MS) {
      return null
    }
    if ((await this.kv.get(`so-of:${trip.appId}`)) === state) {
      await this.kv.delete(`so-of:${trip.appId}`)
    }
    return trip.appId
  }
}
