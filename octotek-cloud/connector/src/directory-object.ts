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

export class DirectoryObject extends DurableObject<Env> {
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
}
