import { describe, expect, it } from 'vitest'
import { isColleagueSkillPath } from './colleague-sync-snapshot'

describe('isColleagueSkillPath', () => {
  it('keeps synced skill files inside skills/', () => {
    expect(isColleagueSkillPath('review/SKILL.md')).toBe(true)
    expect(isColleagueSkillPath('review/refs/notes v2.md')).toBe(true)
    for (const path of [
      'SKILL.md',
      '../SOUL.md',
      'review/../../SOUL.md',
      '/etc/passwd',
      'review\\..\\SOUL.md',
      'C:/x/y',
      '.orca/bot-skill-copies.json',
      'review/.hidden',
      'review/name.',
      'review//SKILL.md'
    ]) {
      expect(isColleagueSkillPath(path)).toBe(false)
    }
  })
})
