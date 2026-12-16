import { useWorkModePolicy } from './use-work-mode-policy'

/** Renders its children only in developer mode: developer guides, GitHub stars and git chrome. */
export function DeveloperModeOnly({ children }: { children: React.ReactNode }): React.ReactNode {
  return useWorkModePolicy().mode === 'developer' ? children : null
}
