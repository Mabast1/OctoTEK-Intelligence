import { Button } from '../../../ui/button'
import { useTranslate } from '@/i18n/use-translate'

type CliProductAliasNoticeProps = {
  aliasPath: string
  busy: boolean
  onAdd: () => void
}

/** OctoTEK: offers the `octotek` command beside an `orca` registered before it existed. */
export function CliProductAliasNotice({
  aliasPath,
  busy,
  onAdd
}: CliProductAliasNoticeProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-xs text-muted-foreground">
        {t(
          'auto.components.settings.CliSection.productAliasMissing',
          '{{path}} is not set up yet.',
          { path: aliasPath }
        )}
      </p>
      <Button variant="outline" size="sm" onClick={onAdd} disabled={busy}>
        {t('auto.components.settings.CliSection.productAliasAdd', 'Add command')}
      </Button>
    </div>
  )
}
