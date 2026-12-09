import { describe, expect, it } from 'vitest'
import { formatCliUserFacingDetail } from './cli-user-facing-detail'

describe('formatCliUserFacingDetail', () => {
  it('maps a symlink to an older app launcher without naming the old app', () => {
    expect(formatCliUserFacingDetail('/usr/local/bin/orca points to an older Orca launcher.')).toBe(
      '/usr/local/bin/orca points to an older launcher.'
    )
  })

  it('maps a symlink to another app through the catalog', () => {
    expect(formatCliUserFacingDetail('/usr/local/bin/orca points to a non-Orca launcher.')).toBe(
      '/usr/local/bin/orca points to a non-Orca launcher.'
    )
  })
})
