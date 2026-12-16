import React from 'react'
import { LazySetupScriptPromptCard as DeveloperSetupScriptPromptCard } from '@/components/sidebar/setup-script-prompts/LazySetupScriptPromptCard'
import { DeveloperModeOnly } from './DeveloperModeOnly'

/** Setup-script prompts are for git worktrees, so Simple mode never shows them. */
export function LazySetupScriptPromptCard(): React.ReactNode {
  return (
    <DeveloperModeOnly>
      <DeveloperSetupScriptPromptCard />
    </DeveloperModeOnly>
  )
}
