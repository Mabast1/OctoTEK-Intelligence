import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import BRAND from '../../../shared/branding/brand.json'
import { COMPANY_NAME, PRODUCT_NAME } from '../../../shared/branding/product-brand'

type ProductLockupProps = {
  /** hero: start screen wordmark. compact: a header next to the logo. */
  size: 'hero' | 'compact'
  className?: string
}

/** "Pintella™" with a small "by OctoTEK" under it, as on the website. Names come from brand.json. */
export function ProductLockup({ size, className }: ProductLockupProps): React.JSX.Element {
  const t = useTranslate()
  const trademark = (BRAND as { trademark?: string }).trademark ?? ''
  const hero = size === 'hero'
  return (
    <span
      data-octotek-lockup={size}
      className={cn(
        'inline-flex flex-col leading-none',
        hero ? 'items-center' : 'items-end',
        className
      )}
    >
      <span
        data-octotek-wordmark={hero ? '' : undefined}
        className={cn(
          'font-bold tracking-tight',
          hero ? 'text-4xl text-foreground' : 'text-base text-foreground'
        )}
      >
        {PRODUCT_NAME}
        {trademark ? (
          <sup
            aria-label={t('branding.trademark', 'trademark')}
            className={cn('font-medium', hero ? 'ml-0.5 text-sm' : 'ml-px text-[9px]')}
            style={{ top: hero ? '-1.1em' : '-0.8em' }}
          >
            {trademark}
          </sup>
        ) : null}
      </span>
      {COMPANY_NAME ? (
        <span
          data-octotek-lockup-company=""
          className={cn(
            'font-medium text-muted-foreground',
            hero ? 'mt-2 text-sm tracking-wide' : 'mt-0.5 text-[10px]'
          )}
        >
          {t('branding.byCompany', 'by {{company}}', { company: COMPANY_NAME })}
        </span>
      ) : null}
    </span>
  )
}
