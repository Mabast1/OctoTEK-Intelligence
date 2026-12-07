import { describe, expect, it } from 'vitest'
import { upstreamVersionOf } from './upstream-version'

describe('upstreamVersionOf', () => {
  it('maps a fork build back to the upstream release it carries', () => {
    expect(upstreamVersionOf('1.4.214006')).toBe('1.4.214')
    expect(upstreamVersionOf('1.4.215000')).toBe('1.4.215')
    expect(upstreamVersionOf('1.4.214006-rc.1')).toBe('1.4.214-rc.1')
  })

  it('leaves upstream versions and unparseable values unchanged', () => {
    expect(upstreamVersionOf('1.4.214')).toBe('1.4.214')
    expect(upstreamVersionOf('dev')).toBe('dev')
  })
})
