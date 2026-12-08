import { readLoginConfig } from '../src/config'
import { createHandler } from '../src/handler'
import { createSupabaseAuth, createSupabaseStore } from '../src/supabase'

// Vercel routes every /v1/* path here (see vercel.json).
let handler: ((request: Request) => Promise<Response>) | undefined

function getHandler() {
  if (!handler) {
    const config = readLoginConfig()
    handler = createHandler({
      config,
      auth: createSupabaseAuth(config),
      store: createSupabaseStore(config)
    })
  }
  return handler
}

export function GET(request: Request): Promise<Response> {
  return getHandler()(request)
}

export function POST(request: Request): Promise<Response> {
  return getHandler()(request)
}

export function PUT(request: Request): Promise<Response> {
  return getHandler()(request)
}
