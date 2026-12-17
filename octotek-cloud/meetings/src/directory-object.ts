// The one Durable Object that holds the Directory (named 'global'): owner handles and every
// colleague address.
import { DurableObject } from 'cloudflare:workers'
import { Directory } from './directory'
import type { Env } from './env'
import type { Kv } from './kv'

export class DirectoryObject extends DurableObject<Env> {
  private get directory(): Directory {
    return new Directory(this.ctx.storage as unknown as Kv)
  }

  handleOf(account: string) {
    return this.directory.handleOf(account)
  }
  claimHandle(account: string, wanted: string) {
    return this.directory.claimHandle(account, wanted)
  }
  claimAddress(account: string, botId: string, name: string, domain: string) {
    return this.directory.claimAddress(account, botId, name, domain)
  }
  owner(address: string) {
    return this.directory.owner(address)
  }
  release(account: string, botId: string) {
    return this.directory.release(account, botId)
  }
}
