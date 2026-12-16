import {
  Building2,
  Code2,
  Handshake,
  Landmark,
  Palette,
  Server,
  Sparkles,
  type LucideIcon
} from 'lucide-react'
import type { Translate } from '@/i18n/use-translate'
import { simpleModeProjectNouns } from './work-mode-nouns'
import type { WorkMode, WorkRoleId } from '../../../shared/work-mode/work-mode-types'

export type WorkRoleCopy = { icon: LucideIcon; label: string; line: string }

export function workRoleCopy(role: WorkRoleId, t: Translate): WorkRoleCopy {
  switch (role) {
    case 'developer':
      return {
        icon: Code2,
        label: t('workMode.roles.developer.label', 'Software development'),
        line: t('workMode.roles.developer.line', 'Code, repos, branches and pull requests.')
      }
    case 'engineering':
      return {
        icon: Building2,
        label: t('workMode.roles.engineering.label', 'Building and HVAC engineering'),
        line: t('workMode.roles.engineering.line', 'Load calcs, specs, submittals and drawings.')
      }
    case 'design':
      return {
        icon: Palette,
        label: t('workMode.roles.design.label', 'Design'),
        line: t('workMode.roles.design.line', 'Research, critiques, specs and handoffs.')
      }
    case 'sales':
      return {
        icon: Handshake,
        label: t('workMode.roles.sales.label', 'Sales'),
        line: t(
          'workMode.roles.sales.line',
          'Account research, call prep, follow-ups and proposals.'
        )
      }
    case 'finance':
      return {
        icon: Landmark,
        label: t('workMode.roles.finance.label', 'Finance'),
        line: t('workMode.roles.finance.line', 'Models, filings, reports and memos.')
      }
    case 'it':
      return {
        icon: Server,
        label: t('workMode.roles.it.label', 'IT and operations'),
        line: t('workMode.roles.it.line', 'Runbooks, tickets, devices and accounts.')
      }
    case 'other':
      return {
        icon: Sparkles,
        label: t('workMode.roles.other.label', 'Something else'),
        line: t('workMode.roles.other.line', 'Documents, research and everyday work.')
      }
  }
}

export function workModeCopy(mode: WorkMode, t: Translate): { label: string; summary: string } {
  return mode === 'simple'
    ? {
        label: t('workMode.modes.simple.label', 'Simple'),
        summary: simpleModeProjectNouns(t).modeSummary
      }
    : {
        label: t('workMode.modes.developer.label', 'Developer'),
        summary: t(
          'workMode.modes.developer.summary',
          'The full workspace: git repos, branches, worktrees, pull requests and checks.'
        )
      }
}
