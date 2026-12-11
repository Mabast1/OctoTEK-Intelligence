import { describe, expect, it, vi } from 'vitest'
import { brandCliMessages, reportCliError } from './cli-message-branding'

// Branding is off under Vitest so upstream copy tests pass; this test turns the rewrite on.
vi.mock('../../shared/branding/product-brand', () => ({
  brandAgentProse: (text: string) => text.replace(/\bOrca\b/g, 'OctoTEK')
}))

describe('brandCliMessages', () => {
  it('brands app-written notes and leaves the user data around them alone', () => {
    const result = {
      ok: true,
      result: {
        message: "Queued. Orca can't notify the agent yet.",
        nextSteps: ['Restart Orca, then retry.'],
        terminal: { tail: 'grep Orca src/index.ts', title: 'Orca repo' },
        warnings: [{ code: 'x', detail: 'Orca is busy' }]
      }
    }
    expect(brandCliMessages(result)).toEqual({
      ok: true,
      result: {
        message: "Queued. OctoTEK can't notify the agent yet.",
        nextSteps: ['Restart OctoTEK, then retry.'],
        terminal: { tail: 'grep Orca src/index.ts', title: 'Orca repo' },
        warnings: [{ code: 'x', detail: 'OctoTEK is busy' }]
      }
    })
  })

  it('returns the same object when nothing changes', () => {
    const value = { result: { message: 'ok', items: [1, 2] } }
    expect(brandCliMessages(value)).toBe(value)
  })
})

describe('reportCliError', () => {
  it('prints the failure with the app named OctoTEK and restores the console', () => {
    const log = console.log
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    reportCliError(new Error("Orca isn't running right now."), false)
    expect(error).toHaveBeenCalledWith("OctoTEK isn't running right now.")
    error.mockRestore()
    expect(console.log).toBe(log)
  })
})
