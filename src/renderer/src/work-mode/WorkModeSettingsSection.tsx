import { useId } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import {
  SettingsRow,
  SettingsSegmentedControl
} from '@/components/settings/form-controls/SettingsFormControls'
import {
  matchesSettingsSearch,
  type SettingsSearchEntry
} from '@/components/settings/search/settings-search'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  readWorkMode,
  workModeEntryUpdate,
  workRoleSelectionUpdate
} from '../../../shared/work-mode/work-mode-policy'
import { WORK_ROLES, readWorkRole } from '../../../shared/work-mode/work-roles'
import type { WorkMode } from '../../../shared/work-mode/work-mode-types'
import { workModeCopy, workRoleCopy } from './work-role-copy'

const NO_ROLE = 'none'

export function getWorkModeSearchEntry(t: Translate): SettingsSearchEntry {
  return {
    title: t('workMode.settings.title', 'Work mode'),
    description: t('workMode.settings.description', 'Simple or Developer, and the work you do.'),
    keywords: ['simple', 'developer', 'role', 'git', 'mode', 'beginner', 'non-coder']
  }
}

/** Settings › General: the role from the first-run picker and the mode it set, both editable. */
export function WorkModeSettingsSection({ query }: { query: string }): React.JSX.Element | null {
  const t = useTranslate()
  const roleLabelId = useId()
  const modeLabelId = useId()
  const modeDescriptionId = useId()
  const workRole = useAppStoreKey('settings', (settings) => settings?.workRole)
  const workMode = useAppStoreKey('settings', readWorkMode)
  if (!matchesSettingsSearch(query, getWorkModeSearchEntry(t))) {
    return null
  }
  const role = readWorkRole(workRole)
  const update = appStoreActions.updateSettings
  return (
    <SettingsGroup
      id="settings-work-mode"
      title={t('workMode.settings.title', 'Work mode')}
      description={t(
        'workMode.settings.groupDescription',
        'Choose how much of the developer toolkit you see. Your choice follows you to every computer you sign in on.'
      )}
    >
      <SettingsRow
        label={t('workMode.settings.roleLabel', 'Your work')}
        labelId={roleLabelId}
        control={
          <Select
            value={role?.id ?? NO_ROLE}
            onValueChange={(value) => {
              const selection = workRoleSelectionUpdate(value)
              if (selection) {
                void update({ ...selection, ...workModeEntryUpdate(selection.workMode) })
              }
            }}
          >
            <SelectTrigger aria-labelledby={roleLabelId} className="min-w-56 max-w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {role ? null : (
                <SelectItem value={NO_ROLE} disabled>
                  {t('workMode.settings.noRole', 'Not chosen')}
                </SelectItem>
              )}
              {WORK_ROLES.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {workRoleCopy(option.id, t).label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={t('workMode.settings.modeLabel', 'Mode')}
        labelId={modeLabelId}
        description={workModeCopy(workMode, t).summary}
        descriptionId={modeDescriptionId}
        control={
          <SettingsSegmentedControl<WorkMode>
            value={workMode}
            onChange={(mode) => void update(workModeEntryUpdate(mode))}
            ariaLabelledBy={modeLabelId}
            ariaDescribedBy={modeDescriptionId}
            options={[
              { value: 'simple', label: workModeCopy('simple', t).label },
              { value: 'developer', label: workModeCopy('developer', t).label }
            ]}
          />
        }
      />
    </SettingsGroup>
  )
}
