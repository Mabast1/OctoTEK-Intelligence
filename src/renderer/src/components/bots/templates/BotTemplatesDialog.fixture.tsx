import { defineFixture } from '../../../component-fixtures/component-fixture'
import { stubBots } from '../../../component-fixtures/fixture-bots'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import type { WorkRoleId } from '../../../../../shared/work-mode/work-mode-types'
import BotTemplatesDialog from './BotTemplatesDialog'

const catalog = (workRole: WorkRoleId, templateId: string) =>
  defineFixture({
    width: 1200,
    store: {
      settings: { ...getDefaultSettings('/Users/fixture'), workRole, workMode: 'simple' },
      modalData: { templateId }
    },
    setup: () => stubBots([]),
    render: () => (
      <div className="h-[820px] bg-background">
        <BotTemplatesDialog />
      </div>
    )
  })

export const hvacRole = catalog('engineering', 'submittal-reviewer')
export const loadCalc = catalog('engineering', 'load-calc-checker')
export const salesRole = catalog('sales', 'account-researcher')
