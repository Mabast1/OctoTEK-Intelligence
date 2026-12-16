import { defineFixture } from '../component-fixtures/component-fixture'
import { WorkRolePicker } from './WorkRolePicker'

const picker = (initialRole: 'engineering' | 'sales' | 'developer') =>
  defineFixture({
    width: 1200,
    render: () => (
      <div className="relative h-[900px] bg-background">
        <WorkRolePicker
          initialRole={initialRole}
          onPick={async () => true}
          onSetUpLater={() => {}}
        />
      </div>
    )
  })

export const hvac = picker('engineering')
export const sales = picker('sales')
export const developer = picker('developer')
