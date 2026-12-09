// The one Durable Object that holds the Directory (named 'global').
import { DurableObject } from 'cloudflare:workers'
import {
  Directory,
  type ConnectResult,
  type ConnectTrip,
  type GitHubLink,
  type InstallationRecord
} from './directory'
import type { Env, GitHubAppCredentials } from './env'
import type { Kv } from './kv'
import type { SlackGrant } from './slack'
import { SlackStore, type SlackApp } from './slack-store'

export class DirectoryObject extends DurableObject<Env> {
  private slackStore?: SlackStore

  private get slack(): SlackStore {
    this.slackStore ??= new SlackStore(this.ctx.storage as unknown as Kv)
    return this.slackStore
  }

  private get directory(): Directory {
    return new Directory(this.ctx.storage as unknown as Kv)
  }

  app() {
    return this.directory.app()
  }
  saveApp(app: GitHubAppCredentials & { ownerLogin: string }) {
    return this.directory.saveApp(app)
  }
  async botUserId(): Promise<string | undefined> {
    return this.ctx.storage.get<string>('bot-user-id')
  }
  async setBotUserId(id: string): Promise<void> {
    await this.ctx.storage.put('bot-user-id', id)
  }
  links(account: string) {
    return this.directory.links(account)
  }
  accountsOf(githubUserId: string) {
    return this.directory.accountsOf(githubUserId)
  }
  link(account: string, link: GitHubLink) {
    return this.directory.link(account, link)
  }
  updateLink(account: string, userId: string, change: Partial<GitHubLink>) {
    return this.directory.updateLink(account, userId, change)
  }
  unlink(account: string, userId?: string) {
    return this.directory.unlink(account, userId)
  }
  startTrip(trip: Omit<ConnectTrip, 'createdAt'>) {
    return this.directory.startTrip(trip)
  }
  trip(state: string) {
    return this.directory.trip(state)
  }
  endTrip(state: string) {
    return this.directory.endTrip(state)
  }
  putResult(result: Omit<ConnectResult, 'expiresAt'>) {
    return this.directory.putResult(result)
  }
  redeem(account: string, code: string) {
    return this.directory.redeem(account, code)
  }
  installation(id: string) {
    return this.directory.installation(id)
  }
  putInstallation(record: InstallationRecord) {
    return this.directory.putInstallation(record)
  }
  deleteInstallation(id: string) {
    return this.directory.deleteInstallation(id)
  }
  accountsIn(installationId: string) {
    return this.directory.accountsIn(installationId)
  }
  setAccountInstallations(account: string, ids: string[]) {
    return this.directory.setAccountInstallations(account, ids)
  }
  firstSight(guid: string) {
    return this.directory.firstSight(guid)
  }

  putSlackGrant(account: string, grant: SlackGrant) {
    return this.slack.putGrant(account, grant)
  }
  slackGrants(account: string) {
    return this.slack.grants(account)
  }
  forgetSlackGrant(account: string, teamId: string) {
    return this.slack.forgetGrant(account, teamId)
  }
  slackGrantToken(account: string, teamId: string) {
    return this.slack.grantToken(account, teamId)
  }
  slackApp(appId: string) {
    return this.slack.app(appId)
  }
  putSlackApp(app: SlackApp) {
    return this.slack.putApp(app)
  }
  updateSlackApp(appId: string, change: Partial<SlackApp>) {
    return this.slack.updateApp(appId, change)
  }
  slackAppsOf(account: string, botId: string, teamId?: string) {
    return this.slack.appsOf(account, botId, teamId)
  }
  installedSlackApps(account: string) {
    return this.slack.installedApps(account)
  }
  startSlackOAuth(appId: string) {
    return this.slack.startOAuth(appId)
  }
  endSlackOAuth(state: string) {
    return this.slack.endOAuth(state)
  }
}
