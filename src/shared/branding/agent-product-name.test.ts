import { afterEach, describe, expect, it, vi } from 'vitest'

// Branding is off under Vitest so upstream tests keep passing; load the module as a real run sees it.
async function brandedModule() {
  vi.stubEnv('VITEST', '')
  vi.resetModules()
  return import('./product-brand')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('agent-facing OctoTEK branding', () => {
  it('rewrites Orca in template words but keeps commands, labels and the word bot', async () => {
    const { brandAgentText } = await brandedModule()
    expect(brandAgentText('Your Orca workspaces')).toBe('Your OctoTEK workspaces')
    expect(brandAgentText('Run `orca bot list` in ~/.orca')).toBe('Run `orca bot list` in ~/.orca')
    expect(brandAgentText('Set ORCA_HOME for the bot')).toBe('Set ORCA_HOME for the bot')
  })

  it('tells agents to call the app OctoTEK', async () => {
    const { AGENT_PRODUCT_NAME_RULE } = await brandedModule()
    expect(AGENT_PRODUCT_NAME_RULE).toContain('always call it OctoTEK, never Orca')
    expect(AGENT_PRODUCT_NAME_RULE).toContain('the OctoTEK CLI skill')
  })

  it('stays out of the way in upstream tests', async () => {
    vi.resetModules()
    const { AGENT_PRODUCT_NAME_RULE, brandAgentText } = await import('./product-brand')
    expect(AGENT_PRODUCT_NAME_RULE).toBe('')
    expect(brandAgentText('Your Orca workspaces')).toBe('Your Orca workspaces')
  })
})
