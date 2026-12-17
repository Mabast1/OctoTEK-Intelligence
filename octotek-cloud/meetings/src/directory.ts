// The one place that knows every colleague address: which account and colleague an email to
// nova.sarah@meet.pintella.ai is for, and each owner's handle (the part after the dot).
import type { Kv } from './kv'

export type AddressOwner = { account: string; botId: string }

const RESERVED = new Set([
  'admin',
  'support',
  'help',
  'postmaster',
  'abuse',
  'noreply',
  'no-reply',
  'meet',
  'mail',
  'root'
])

/** Lowercase letters, digits and dashes, from any name (accents dropped). */
export function slug(text: string, fallback: string): string {
  const plain = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
    .replace(/-+$/g, '')
  return plain || fallback
}

export class Directory {
  constructor(private readonly kv: Kv) {}

  async handleOf(account: string): Promise<string | undefined> {
    return this.kv.get<string>(`account-handle:${account}`)
  }

  /** The owner's handle, chosen once from what they asked for, made unique with a number. */
  async claimHandle(account: string, wanted: string): Promise<string> {
    const existing = await this.handleOf(account)
    if (existing) {
      return existing
    }
    const base = slug(wanted, 'team')
    for (let attempt = 0; attempt < 1000; attempt++) {
      const candidate = attempt === 0 && !RESERVED.has(base) ? base : `${base}${attempt + 1}`
      if (!(await this.kv.get<string>(`handle:${candidate}`))) {
        await this.kv.put(`handle:${candidate}`, account)
        await this.kv.put(`account-handle:${account}`, candidate)
        return candidate
      }
    }
    throw new Error('no_handle')
  }

  /**
   * The colleague's address for its current name. A renamed colleague gets a new address and
   * keeps the old ones, so invites already sent still reach it.
   */
  async claimAddress(
    account: string,
    botId: string,
    name: string,
    domain: string
  ): Promise<string> {
    const handle = await this.handleOf(account)
    if (!handle) {
      throw new Error('no_handle')
    }
    const base = slug(name, 'colleague')
    for (let attempt = 0; attempt < 100; attempt++) {
      const local = `${attempt === 0 ? base : `${base}${attempt + 1}`}.${handle}`
      const owner = await this.kv.get<AddressOwner>(`address:${local}`)
      if (!owner) {
        await this.kv.put(`address:${local}`, { account, botId })
        await this.kv.put(`bot-address:${account}:${botId}:${local}`, true)
        return `${local}@${domain}`
      }
      if (owner.account === account && owner.botId === botId) {
        return `${local}@${domain}`
      }
    }
    throw new Error('no_address')
  }

  /** Who an address belongs to; plus-tags and case are ignored. */
  async owner(address: string): Promise<AddressOwner | undefined> {
    const local = address.toLowerCase().split('@')[0]?.split('+')[0] ?? ''
    return local ? this.kv.get<AddressOwner>(`address:${local}`) : undefined
  }

  async release(account: string, botId: string): Promise<void> {
    for (const key of (await this.kv.list({ prefix: `bot-address:${account}:${botId}:` })).keys()) {
      await this.kv.delete(`address:${key.split(':').at(-1)}`)
      await this.kv.delete(key)
    }
  }
}
