// What spans accounts: the GitHub App's settings, who is linked as which GitHub user, the one-trip
// connects in flight, which accounts' bots work in which installation, and webhook dedupe.
import type { ConnectorConnectRedeem } from '@orca-cloud/connector-contract'
import { randomCode } from './crypto'
import type { GitHubAppCredentials } from './env'
import type { GitHubUserToken } from './github'
import type { Kv } from './kv'

export const TRIP_TTL_MS = 10 * 60_000
const DEDUPE_TTL_MS = 3 * 24 * 60 * 60_000

export type GitHubLink = {
  userId: string
  login: string
  name: string
  linkedAt: number
  /** Installations this person could reach when last checked. */
  installations: string[]
  checkedAt: number
  token?: GitHubUserToken
}

export type ConnectTrip = {
  account: string
  source: 'github'
  createdAt: number
  loopbackPort?: number
  loopbackNonce?: string
  /** GitHub: go on to the install page unless the person already reaches this login. */
  addAccess?: { workspace?: string }
}

export type ConnectResult = {
  account: string
  expiresAt: number
  redeem: ConnectorConnectRedeem
  link: GitHubLink
}

export type InstallationRecord = {
  id: string
  accountLogin: string
  accountId: string
  /** Null when the app may use every repository of that account. */
  repositories: string[] | null
  checkedAt: number
}

export class Directory {
  constructor(
    private readonly kv: Kv,
    private readonly now: () => number = Date.now
  ) {}

  // The app's settings, saved once by the setup flow (secrets in Cloudflare win over these).
  async app(): Promise<(GitHubAppCredentials & { ownerLogin: string }) | null> {
    return (await this.kv.get('app')) ?? null
  }

  async saveApp(app: GitHubAppCredentials & { ownerLogin: string }): Promise<boolean> {
    if (await this.kv.get('app')) {
      return false
    }
    await this.kv.put('app', app)
    return true
  }

  async links(account: string): Promise<GitHubLink[]> {
    return (await this.kv.get<GitHubLink[]>(`links:${account}`)) ?? []
  }

  async accountsOf(githubUserId: string): Promise<string[]> {
    return (await this.kv.get<string[]>(`user:${githubUserId}`)) ?? []
  }

  /** Links one more GitHub user to the account (many to many), or refreshes the one it has. */
  async link(account: string, link: GitHubLink): Promise<void> {
    const links = (await this.links(account)).filter((existing) => existing.userId !== link.userId)
    const earlier = (await this.links(account)).find((existing) => existing.userId === link.userId)
    links.push({ ...link, linkedAt: earlier?.linkedAt ?? link.linkedAt })
    links.sort((a, b) => a.linkedAt - b.linkedAt)
    await this.kv.put(`links:${account}`, links)
    const accounts = new Set(await this.accountsOf(link.userId))
    accounts.add(account)
    await this.kv.put(`user:${link.userId}`, [...accounts])
  }

  async updateLink(account: string, userId: string, change: Partial<GitHubLink>): Promise<void> {
    const links = await this.links(account)
    const index = links.findIndex((link) => link.userId === userId)
    if (index >= 0) {
      links[index] = { ...links[index]!, ...change, userId }
      await this.kv.put(`links:${account}`, links)
    }
  }

  /** Unlinks one user, or all of the account's when none is named; false when none was linked. */
  async unlink(account: string, userId?: string): Promise<boolean> {
    const links = await this.links(account)
    const gone = links.filter((link) => userId === undefined || link.userId === userId)
    if (gone.length === 0) {
      return false
    }
    await this.kv.put(
      `links:${account}`,
      links.filter((link) => !gone.includes(link))
    )
    for (const link of gone) {
      const accounts = (await this.accountsOf(link.userId)).filter((other) => other !== account)
      if (accounts.length > 0) {
        await this.kv.put(`user:${link.userId}`, accounts)
      } else {
        await this.kv.delete(`user:${link.userId}`)
      }
    }
    return true
  }

  /** A new start voids the account's earlier trip. The state is what GitHub hands back. */
  async startTrip(trip: Omit<ConnectTrip, 'createdAt'>): Promise<string> {
    const earlier = await this.kv.get<string>(`trip-of:${trip.account}`)
    if (earlier) {
      await this.kv.delete(`trip:${earlier}`)
    }
    const state = randomCode()
    await this.kv.put(`trip:${state}`, { ...trip, createdAt: this.now() })
    await this.kv.put(`trip-of:${trip.account}`, state)
    return state
  }

  async trip(state: string): Promise<ConnectTrip | null> {
    const trip = await this.kv.get<ConnectTrip>(`trip:${state}`)
    return trip && this.now() - trip.createdAt <= TRIP_TTL_MS ? trip : null
  }

  async endTrip(state: string): Promise<void> {
    const trip = await this.kv.get<ConnectTrip>(`trip:${state}`)
    await this.kv.delete(`trip:${state}`)
    if (trip && (await this.kv.get(`trip-of:${trip.account}`)) === state) {
      await this.kv.delete(`trip-of:${trip.account}`)
    }
  }

  /** Keeps what a finished trip proved under a one-time code, for its account to redeem. */
  async putResult(result: Omit<ConnectResult, 'expiresAt'>): Promise<string> {
    const code = randomCode()
    await this.kv.put(`result:${code}`, { ...result, expiresAt: this.now() + TRIP_TTL_MS })
    return code
  }

  /** Spends a code: only its own account may, and only once, within its 10 minutes. */
  async redeem(
    account: string,
    code: string
  ): Promise<
    { ok: true; result: ConnectResult } | { ok: false; error: 'expired' | 'wrong_account' }
  > {
    const result = await this.kv.get<ConnectResult>(`result:${code}`)
    if (!result || result.expiresAt <= this.now()) {
      return { ok: false, error: 'expired' }
    }
    if (result.account !== account) {
      return { ok: false, error: 'wrong_account' }
    }
    await this.kv.delete(`result:${code}`)
    await this.link(account, result.link)
    return { ok: true, result }
  }

  async installation(id: string): Promise<InstallationRecord | null> {
    return (await this.kv.get<InstallationRecord>(`inst:${id}`)) ?? null
  }

  async putInstallation(record: InstallationRecord): Promise<void> {
    await this.kv.put(`inst:${record.id}`, record)
  }

  async deleteInstallation(id: string): Promise<void> {
    await this.kv.delete(`inst:${id}`)
  }

  /** The accounts whose bots said, in their latest hello, that they work in this installation. */
  async accountsIn(installationId: string): Promise<string[]> {
    return (await this.kv.get<string[]>(`inst-accounts:${installationId}`)) ?? []
  }

  async setAccountInstallations(account: string, installationIds: string[]): Promise<void> {
    const before = (await this.kv.get<string[]>(`account-insts:${account}`)) ?? []
    const after = [...new Set(installationIds)]
    for (const id of new Set([...before, ...after])) {
      const accounts = new Set(await this.accountsIn(id))
      if (after.includes(id)) {
        accounts.add(account)
      } else {
        accounts.delete(account)
      }
      await this.kv.put(`inst-accounts:${id}`, [...accounts])
    }
    await this.kv.put(`account-insts:${account}`, after)
  }

  /** True the first time a webhook delivery id is seen. */
  async firstSight(deliveryGuid: string): Promise<boolean> {
    const key = `seen:${deliveryGuid}`
    if (await this.kv.get(key)) {
      return false
    }
    await this.kv.put(key, this.now())
    if (Math.random() < 0.02) {
      const cutoff = this.now() - DEDUPE_TTL_MS
      for (const [old, at] of await this.kv.list<number>({ prefix: 'seen:' })) {
        if (at < cutoff) {
          await this.kv.delete(old)
        }
      }
    }
    return true
  }
}
