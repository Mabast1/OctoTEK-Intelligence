import { describe, expect, it } from 'vitest'
import {
  getWorkModePolicy,
  readWorkMode,
  workModeEntryUpdate,
  workRoleSelectionUpdate
} from './work-mode-policy'
import { WORK_ROLES } from './work-roles'

describe('work mode policy', () => {
  it('keeps the full app when the mode is missing or not one we know', () => {
    for (const settings of [null, undefined, {}, { workMode: 'Simple' }, { workMode: 1 }]) {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: synced settings can carry any value.
      expect(readWorkMode(settings as never)).toBe('developer')
    }
    expect(getWorkModePolicy(null).showGit).toBe(true)
  })

  it('hides git and developer setup only in simple mode', () => {
    expect(getWorkModePolicy({ workMode: 'simple' })).toEqual({
      mode: 'simple',
      showGit: false,
      showTaskBoard: false,
      askAgentSurface: false,
      showDeveloperSetupSteps: false,
      createProjectsAsFolders: true,
      offerClone: false
    })
  })

  it('turns on simple mode for every role except software development', () => {
    expect(WORK_ROLES.map((role) => [role.id, workRoleSelectionUpdate(role.id)?.workMode])).toEqual(
      [
        ['developer', 'developer'],
        ['engineering', 'simple'],
        ['design', 'simple'],
        ['sales', 'simple'],
        ['finance', 'simple'],
        ['it', 'simple'],
        ['other', 'simple']
      ]
    )
    expect(workRoleSelectionUpdate('hacker')).toBeNull()
  })

  it('makes chat the default surface for every role that opens in simple mode', () => {
    for (const role of WORK_ROLES) {
      const selection = workRoleSelectionUpdate(role.id)!
      const surface = workModeEntryUpdate(selection.workMode).agentDefaultSurface
      expect([role.id, surface]).toEqual([role.id, role.id === 'developer' ? undefined : 'chat'])
    }
  })
})
