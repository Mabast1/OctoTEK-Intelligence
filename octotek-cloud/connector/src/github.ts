// GitHub REST calls as the OctoTEK GitHub App (installation tokens) or as a signed-in person.
import { githubAppJwt } from './crypto'
import type { GitHubAppCredentials } from './env'

const API = 'https://api.github.com'
const USER_AGENT = 'octotek-connector'

export class GitHubError extends Error {
  constructor(
    readonly status: number,
    readonly body: string
  ) {
    super(`github_${status}`)
  }
}

type Fetch = typeof fetch

export type GitHubDeps = {
  credentials: () => Promise<GitHubAppCredentials | null>
  fetchImpl?: Fetch
  now?: () => number
}

export class GitHubClient {
  private readonly fetchImpl: Fetch
  private readonly now: () => number
  private readonly tokens = new Map<string, { token: string; expiresAt: number }>()

  constructor(private readonly deps: GitHubDeps) {
    this.fetchImpl = deps.fetchImpl ?? ((input, init) => fetch(input, init))
    this.now = deps.now ?? Date.now
  }

  async app(): Promise<GitHubAppCredentials> {
    const credentials = await this.deps.credentials()
    if (!credentials) {
      throw new GitHubError(503, 'github_app_not_set_up')
    }
    return credentials
  }

  async request<T>(
    path: string,
    init: { method?: string; token: string; body?: unknown; scheme?: 'Bearer' | 'token' }
  ): Promise<T> {
    const response = await this.fetchImpl(path.startsWith('http') ? path : `${API}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        accept: 'application/vnd.github+json',
        ...(init.token ? { authorization: `${init.scheme ?? 'Bearer'} ${init.token}` } : {}),
        'user-agent': USER_AGENT,
        'x-github-api-version': '2022-11-28',
        ...(init.body === undefined ? {} : { 'content-type': 'application/json' })
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body)
    })
    const text = await response.text()
    if (!response.ok) {
      throw new GitHubError(response.status, text.slice(0, 500))
    }
    return (text ? JSON.parse(text) : null) as T
  }

  async appJwt(): Promise<string> {
    const app = await this.app()
    return githubAppJwt(app.appId, app.privateKey, this.now())
  }

  /** An installation token, kept until a few minutes before GitHub expires it. */
  async installationToken(installationId: string): Promise<string> {
    const cached = this.tokens.get(installationId)
    if (cached && cached.expiresAt - 5 * 60_000 > this.now()) {
      return cached.token
    }
    const answer = await this.request<{ token: string; expires_at: string }>(
      `/app/installations/${installationId}/access_tokens`,
      { method: 'POST', token: await this.appJwt() }
    )
    this.tokens.set(installationId, {
      token: answer.token,
      expiresAt: Date.parse(answer.expires_at)
    })
    return answer.token
  }

  /** Calls GitHub as the app inside one installation. */
  async asInstallation<T>(
    installationId: string,
    path: string,
    init: { method?: string; body?: unknown } = {}
  ): Promise<T> {
    return this.request<T>(path, { ...init, token: await this.installationToken(installationId) })
  }

  async installation(installationId: string): Promise<GitHubInstallation> {
    return this.request<GitHubInstallation>(`/app/installations/${installationId}`, {
      token: await this.appJwt()
    })
  }

  /** The repositories an installation picked; null when it covers all of its account's. */
  async installationRepositories(installationId: string): Promise<string[]> {
    const answer = await this.asInstallation<{ repositories: { full_name: string }[] }>(
      installationId,
      '/installation/repositories?per_page=100'
    )
    return answer.repositories.map((repo) => repo.full_name)
  }

  /** Trades an OAuth code from the app's user sign-in for that person's token. */
  async exchangeUserCode(code: string, redirectUri: string): Promise<GitHubUserToken> {
    const app = await this.app()
    const response = await this.fetchImpl('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'user-agent': USER_AGENT
      },
      body: JSON.stringify({
        client_id: app.clientId,
        client_secret: app.clientSecret,
        code,
        redirect_uri: redirectUri
      })
    })
    const body = (await response.json()) as {
      access_token?: string
      refresh_token?: string
      expires_in?: number
      error?: string
    }
    if (!body.access_token) {
      throw new GitHubError(400, body.error ?? 'no_token')
    }
    return {
      accessToken: body.access_token,
      refreshToken: body.refresh_token,
      expiresAt: body.expires_in ? this.now() + body.expires_in * 1000 : undefined
    }
  }

  async refreshUserToken(refreshToken: string): Promise<GitHubUserToken> {
    const app = await this.app()
    const response = await this.fetchImpl('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'user-agent': USER_AGENT
      },
      body: JSON.stringify({
        client_id: app.clientId,
        client_secret: app.clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      })
    })
    const body = (await response.json()) as {
      access_token?: string
      refresh_token?: string
      expires_in?: number
      error?: string
    }
    if (!body.access_token) {
      throw new GitHubError(401, body.error ?? 'refresh_failed')
    }
    return {
      accessToken: body.access_token,
      refreshToken: body.refresh_token ?? refreshToken,
      expiresAt: body.expires_in ? this.now() + body.expires_in * 1000 : undefined
    }
  }

  async userOf(
    token: string
  ): Promise<{ id: number; login: string; name: string | null; email: string | null }> {
    return this.request('/user', { token })
  }

  /** The app's installations this person can reach. */
  async userInstallations(token: string): Promise<GitHubInstallation[]> {
    const answer = await this.request<{ installations: GitHubInstallation[] }>(
      '/user/installations?per_page=100',
      { token }
    )
    return answer.installations
  }

  /** Turns the code from GitHub's app-manifest flow into the new app's settings. */
  async convertManifest(code: string): Promise<GitHubAppCredentials & { ownerLogin: string }> {
    const response = await this.fetchImpl(
      `${API}/app-manifests/${encodeURIComponent(code)}/conversions`,
      {
        method: 'POST',
        headers: { accept: 'application/vnd.github+json', 'user-agent': USER_AGENT }
      }
    )
    if (!response.ok) {
      throw new GitHubError(response.status, (await response.text()).slice(0, 500))
    }
    const body = (await response.json()) as {
      id: number
      slug: string
      pem: string
      webhook_secret: string
      client_id: string
      client_secret: string
      owner: { login: string }
    }
    return {
      appId: String(body.id),
      slug: body.slug,
      privateKey: body.pem,
      webhookSecret: body.webhook_secret,
      clientId: body.client_id,
      clientSecret: body.client_secret,
      ownerLogin: body.owner.login
    }
  }
}

export type GitHubInstallation = {
  id: number
  account: { login: string; id: number; type?: string } | null
  repository_selection?: 'all' | 'selected'
}

export type GitHubUserToken = { accessToken: string; refreshToken?: string; expiresAt?: number }
