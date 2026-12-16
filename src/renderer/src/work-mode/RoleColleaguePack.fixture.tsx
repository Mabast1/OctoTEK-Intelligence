import { defineFixture } from '../component-fixtures/component-fixture'
import { stubBots } from '../component-fixtures/fixture-bots'
import { getDefaultSettings } from '../../../shared/orca-profiles/constants'
import { RoleColleaguePackRow } from './RoleColleaguePack'

const roleFixture = (workRole: 'engineering' | 'sales' | 'design') =>
  defineFixture({
    width: 512,
    store: { settings: { ...getDefaultSettings('/Users/fixture'), workRole, workMode: 'simple' } },
    setup: () => stubBots([]),
    render: () => (
      <div className="bg-background p-6">
        <RoleColleaguePackRow />
      </div>
    )
  })

export const hvac = roleFixture('engineering')
export const sales = roleFixture('sales')
export const design = roleFixture('design')
