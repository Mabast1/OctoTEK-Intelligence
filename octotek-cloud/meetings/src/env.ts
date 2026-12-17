// Everything the meetings service reads from Cloudflare: bindings, plain settings and secrets.
import type { AccountObject } from './account-object'
import type { DirectoryObject } from './directory-object'

export type Env = {
  ACCOUNTS: DurableObjectNamespace<AccountObject>
  DIRECTORY: DurableObjectNamespace<DirectoryObject>
  /** Public address of this service, no trailing slash (https://meet.pintella.ai). */
  PUBLIC_URL?: string
  /** The domain of colleague addresses (nova.sarah@meet.pintella.ai). */
  MAIL_DOMAIN?: string
  LOGIN_ISSUER?: string
  LOGIN_JWKS_URL?: string
  RECALL_REGION?: string
  /** Secrets. */
  RECALL_API_KEY?: string
  RECALL_WEBHOOK_SECRET?: string
  TILE_SECRET?: string
  ANTHROPIC_API_KEY?: string
  NOTES_MODEL?: string
  /** Speech for colleagues that answer out loud in calls. */
  ELEVENLABS_API_KEY?: string
  VOICE_MODEL?: string
  REPLY_MODEL?: string
}

export type ServiceConfig = {
  publicUrl: string
  mailDomain: string
  loginIssuer: string
  loginJwksUrl: string
}

export function readServiceConfig(env: Env, requestUrl?: string): ServiceConfig {
  const publicUrl = (
    env.PUBLIC_URL?.trim() || (requestUrl ? new URL(requestUrl).origin : 'https://meet.pintella.ai')
  ).replace(/\/+$/, '')
  const loginIssuer = (env.LOGIN_ISSUER?.trim() || 'https://portal.octotek.io').replace(/\/+$/, '')
  return {
    publicUrl,
    mailDomain: env.MAIL_DOMAIN?.trim() || new URL(publicUrl).host,
    loginIssuer,
    loginJwksUrl: env.LOGIN_JWKS_URL?.trim() || `${loginIssuer}/.well-known/jwks.json`
  }
}
