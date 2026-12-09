// OctoTEK: projects from the account's other computers that aren't on this one yet.
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import type { MissingSyncedProject } from '../../../../../../shared/octotek/project-sync'
import type { OctotekSyncStatus } from '../../../../../../shared/octotek/octotek-sync-status'

async function cloneProject(project: MissingSyncedProject, t: Translate): Promise<void> {
  const destination = await window.api.repos.pickDirectory()
  if (!destination) {
    return
  }
  const repo = await window.api.repos.clone({ url: project.remoteUrl, destination })
  toast.success(
    t('settings.octotekSync.projectCloned', 'Cloned {{name}}', { name: repo.displayName })
  )
}

async function locateProject(project: MissingSyncedProject): Promise<void> {
  const path = await window.api.repos.pickFolder()
  if (path) {
    await useAppStore.getState().addRepoPath(path, 'git', { displayName: project.name })
  }
}

async function runProjectAction(
  action: () => Promise<void>,
  setBusy: (key: string | null) => void,
  key: string,
  t: Translate
): Promise<void> {
  setBusy(key)
  try {
    await action()
  } catch (error) {
    toast.error(t('settings.octotekSync.projectFailed', 'That didn’t work'), {
      description: error instanceof Error ? error.message : String(error)
    })
  } finally {
    setBusy(null)
  }
}

export function OctotekMissingProjects({
  missing,
  onStatus
}: {
  missing: MissingSyncedProject[]
  onStatus: (status: OctotekSyncStatus) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const [busy, setBusy] = useState<string | null>(null)
  if (missing.length === 0) {
    return null
  }
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">
        {t('settings.octotekSync.missingTitle', 'Projects from your other computers')}
      </p>
      <ul className="space-y-1">
        {missing.map((project) => (
          <li key={project.key} className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{project.name}</p>
              <p className="truncate text-xs text-muted-foreground">{project.key}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() =>
                void runProjectAction(() => cloneProject(project, t), setBusy, project.key, t)
              }
            >
              {t('settings.octotekSync.clone', 'Clone')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() =>
                void runProjectAction(() => locateProject(project), setBusy, project.key, t)
              }
            >
              {t('settings.octotekSync.locate', 'Locate')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy !== null}
              onClick={() =>
                void runProjectAction(
                  async () =>
                    onStatus(await window.api.orcaProfiles.octotekSyncDismissProject(project.key)),
                  setBusy,
                  project.key,
                  t
                )
              }
            >
              {t('settings.octotekSync.dismiss', 'Dismiss')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
