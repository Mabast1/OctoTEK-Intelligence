import { describe, expect, it } from 'vitest'
import worker from '../src/worker'

const env = {
  SUPABASE_URL: 'https://project.supabase.test',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
  SUPABASE_SECRET_KEY: 'sb_secret_x',
  OCTOTEK_CODE_SECRET: 'secret'
}

describe('Cloudflare worker entry', () => {
  it('answers the health check from env settings', async () => {
    const response = await worker.fetch(
      new Request('https://octotek-login.example.workers.dev/v1/health'),
      env
    )
    expect(await response.json()).toEqual({ ok: true })
  })

  it('refuses to start without the Supabase secret key', async () => {
    const { SUPABASE_SECRET_KEY: _omit, ...partial } = env
    const response = await worker.fetch(new Request('https://x.workers.dev/v1/health'), partial)
    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: 'missing_env_SUPABASE_SECRET_KEY' })
  })
})
