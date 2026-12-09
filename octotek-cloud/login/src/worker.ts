import { readLoginConfig } from './config'
import { createHandler } from './handler'
import { createSupabaseArtifactStore, createSupabaseAuth, createSupabaseStore } from './supabase'

type Env = Record<string, string | undefined>

let cached: { env: Env; handle: (request: Request) => Promise<Response> } | undefined

function handlerFor(env: Env) {
  if (!cached || cached.env !== env) {
    const config = readLoginConfig(env)
    cached = {
      env,
      handle: createHandler({
        config,
        auth: createSupabaseAuth(config),
        store: createSupabaseStore(config),
        artifacts: createSupabaseArtifactStore(config)
      })
    }
  }
  return cached.handle
}

// Cloudflare Workers entry point (see wrangler.toml).
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    let handle: (request: Request) => Promise<Response>
    try {
      handle = handlerFor(env)
    } catch (error) {
      // A missing setting names itself, so setup mistakes are easy to spot from a browser.
      const message = error instanceof Error ? error.message : 'misconfigured'
      return new Response(JSON.stringify({ error: message }), {
        status: 500,
        headers: { 'content-type': 'application/json' }
      })
    }
    return handle(request)
  }
}
