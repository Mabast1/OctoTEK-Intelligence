import OnboardingFlow from '@/components/onboarding/OnboardingFlow'
import { WorkRoleGate } from './WorkRoleGate'

type Props = React.ComponentProps<typeof OnboardingFlow>

/** The welcome flow, opened by "What kind of work do you do?" on a first run. */
export default function OnboardingFlowWithWorkRole(props: Props): React.JSX.Element {
  return (
    <WorkRoleGate>
      <OnboardingFlow {...props} />
    </WorkRoleGate>
  )
}
