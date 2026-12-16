import React from 'react'
import DeveloperSetupScriptPromptCard from '@/components/sidebar/setup-script-prompts/SetupScriptPromptCard'
import { DeveloperModeOnly } from './DeveloperModeOnly'

/** Setup-script prompts are for git worktrees, so Simple mode never shows them. */
export default function SetupScriptPromptCard(): React.ReactNode {
  return (
    <DeveloperModeOnly>
      <DeveloperSetupScriptPromptCard />
    </DeveloperModeOnly>
  )
}
