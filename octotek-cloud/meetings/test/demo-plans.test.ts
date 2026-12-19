import { describe, expect, it } from 'vitest'
import { parsePlan, planScenes } from '../src/demo-plans'

describe('demo plans', () => {
  it('only start at http pages and only roam the sites named', () => {
    expect(parsePlan('tour', { title: 'Tour', url: 'javascript:alert(1)' }, 1)).toBe('invalid_url')
    expect(parsePlan('../x', { title: 'Tour', url: 'https://a.com' }, 1)).toBe('invalid_id')
    const plan = parsePlan(
      'tour',
      {
        title: 'Tour',
        url: 'https://app.acme.com/',
        allow: ['auth.acme.com', 'not a host'],
        // A plan cannot smuggle in its own browser scene with other sites.
        scenes: [
          { kind: 'browser', url: 'https://evil.io' },
          { kind: 'title', title: 'Hi' }
        ]
      },
      1
    )
    if (typeof plan === 'string') throw new Error(plan)
    expect(planScenes(plan)).toEqual([
      { kind: 'title', title: 'Hi' },
      { kind: 'browser', title: 'Tour', url: 'https://app.acme.com/', allow: ['auth.acme.com'] }
    ])
  })
})
