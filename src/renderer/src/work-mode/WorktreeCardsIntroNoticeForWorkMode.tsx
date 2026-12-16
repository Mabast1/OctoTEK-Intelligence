import React from 'react'
import { WorktreeCardsIntroNotice as DeveloperWorktreeCardsIntroNotice } from '@/components/sidebar/workspace-card/template/WorktreeCardsIntroNotice'
import { DeveloperModeOnly } from './DeveloperModeOnly'

/** The "Customize your cards" tour talks about workspace cards, so Simple mode skips it. */
export function WorktreeCardsIntroNotice(): React.ReactNode {
  return (
    <DeveloperModeOnly>
      <DeveloperWorktreeCardsIntroNotice />
    </DeveloperModeOnly>
  )
}
