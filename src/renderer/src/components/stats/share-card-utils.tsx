import type {
  ClaudeUsageDailyPoint,
  ClaudeUsageSummary
} from '../../../../shared/agent-usage/analytics/claude-usage-types'
import type {
  CodexUsageDailyPoint,
  CodexUsageSummary
} from '../../../../shared/agent-usage/analytics/codex-usage-types'
import { getIntlLocale, translate } from '@/i18n/i18n'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import { GitHubIcon } from '@/components/icons/GitHubIcon'
import { PRODUCT_REPOSITORY_LABEL } from '../../../../shared/branding/product-brand'

export type ClaudeShareData = {
  provider: 'claude'
  summary: ClaudeUsageSummary
  daily: ClaudeUsageDailyPoint[]
}

export type CodexShareData = {
  provider: 'codex'
  summary: CodexUsageSummary
  daily: CodexUsageDailyPoint[]
}

export function formatTokens(value: number, intlLocale: string = getIntlLocale()): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`
  }
  return value.toLocaleString(intlLocale)
}

export function formatCost(value: number | null): string {
  if (value === null) {
    return 'n/a'
  }
  return value < 0.01 ? `$${value.toFixed(4)}` : `$${value.toFixed(2)}`
}

export function formatDateRange(range: string, intlLocale: string = getIntlLocale()): string {
  const now = new Date()
  const end = now.toLocaleDateString(intlLocale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
  if (range === 'all') {
    return `Through ${end}`
  }
  const days = Number.parseInt(range)
  if (Number.isNaN(days)) {
    return end
  }
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1))
  const startStr = start.toLocaleDateString(intlLocale, { month: 'short', day: 'numeric' })
  return `${startStr} – ${end}`
}

export const RANGE_LABELS: Record<string, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All time'
}

export function getDailyTotal(entry: ClaudeUsageDailyPoint | CodexUsageDailyPoint): number {
  if ('cacheReadTokens' in entry) {
    return entry.inputTokens + entry.outputTokens + entry.cacheReadTokens + entry.cacheWriteTokens
  }
  return entry.totalTokens
}

export type DailySegment = { key: string; value: number; color: string }

export function getDailySegments(
  entry: ClaudeUsageDailyPoint | CodexUsageDailyPoint
): DailySegment[] {
  // Preserve chart segment order in the bottom-aligned stack.
  if ('cacheReadTokens' in entry) {
    return [
      { key: 'cache-write', value: entry.cacheWriteTokens, color: 'rgba(217, 70, 239, 0.7)' },
      { key: 'cache-read', value: entry.cacheReadTokens, color: 'rgba(251, 191, 36, 0.7)' },
      { key: 'output', value: entry.outputTokens, color: 'rgba(52, 211, 153, 0.8)' },
      { key: 'input', value: entry.inputTokens, color: 'rgba(56, 189, 248, 0.8)' }
    ]
  }
  return [
    { key: 'input', value: entry.inputTokens, color: 'rgba(56, 189, 248, 0.8)' },
    { key: 'output', value: entry.outputTokens, color: 'rgba(52, 211, 153, 0.8)' },
    { key: 'cached', value: entry.cachedInputTokens, color: 'rgba(251, 191, 36, 0.7)' },
    { key: 'reasoning', value: entry.reasoningOutputTokens, color: 'rgba(217, 70, 239, 0.7)' }
  ]
}

export function getLegendItems(provider: 'claude' | 'codex', t: Translate = translate) {
  if (provider === 'claude') {
    return [
      {
        label: t('auto.components.stats.share.card.utils.c2d7b23d57', 'Input'),
        color: 'rgba(56, 189, 248, 0.8)'
      },
      {
        label: t('auto.components.stats.share.card.utils.33d38e2177', 'Output'),
        color: 'rgba(52, 211, 153, 0.8)'
      },
      {
        label: t('auto.components.stats.share.card.utils.cc28cb965e', 'Cache read'),
        color: 'rgba(251, 191, 36, 0.7)'
      },
      {
        label: t('auto.components.stats.share.card.utils.9d166247ee', 'Cache write'),
        color: 'rgba(217, 70, 239, 0.7)'
      }
    ]
  }
  return [
    {
      label: t('auto.components.stats.share.card.utils.c2d7b23d57', 'Input'),
      color: 'rgba(56, 189, 248, 0.8)'
    },
    {
      label: t('auto.components.stats.share.card.utils.33d38e2177', 'Output'),
      color: 'rgba(52, 211, 153, 0.8)'
    },
    {
      label: t('auto.components.stats.share.card.utils.4ee864629a', 'Cached input'),
      color: 'rgba(251, 191, 36, 0.7)'
    },
    {
      label: t('auto.components.stats.share.card.utils.7080aeaebb', 'Reasoning'),
      color: 'rgba(217, 70, 239, 0.7)'
    }
  ]
}

export function OrcaLogo(): React.JSX.Element {
  return (
    <svg
      width={26}
      height={26}
      viewBox="0 0 470 600"
      xmlns="http://www.w3.org/2000/svg"
      style={{ opacity: 0.9, verticalAlign: 'middle' }}
    >
      <path
        style={{ fill: '#ffffff' }}
        fillRule="evenodd"
        d="M293 598.98C277.1 598.17 272.24 597.08 261.5 591.95C248.03 585.5 238.7 576.29 232.32 563.13C219.72 537.14 227.31 506.06 248.72 496C258.67 491.32 266.76 492.36 272.38 499.04C276.08 503.44 275.77 507.38 271 516.38C268.8 520.53 267 525.05 267 526.43C267 530.04 272.44 535.8 276.58 536.58C285.53 538.26 292.77 533.3 298.61 521.47C303.17 512.25 304.19 501.46 301.61 489.85C296.09 465.03 280.76 453 254.66 453C235.19 453 217.7 462.01 202.57 479.82C195.2 488.5 192.28 493.36 173.31 528.5C165.89 542.25 156.95 557.83 153.44 563.12C137.52 587.13 116.22 599 89.01 599C64.07 599 43.19 590.09 24.53 571.5C14.24 561.24 9.65 554.65 5.33 543.96C-5.15 518.03 0.83 487.37 19.74 470.01C31.9 458.85 48.08 453.58 63.36 455.81C73.51 457.29 84.32 462.27 89.93 468.04C97.38 475.72 103.13 492.09 101.49 500.93C100.69 505.24 95.53 515.21 92.83 517.65C91.15 519.17 90.75 519.22 89.95 517.96C89.45 517.16 89.02 515.7 89.02 514.72C88.99 511.57 85.99 505.6 82.7 502.13C72.5 491.38 54.78 493.11 48.22 505.5C47.25 507.34 46.63 511.01 46.62 515C46.59 526.91 54.53 539.17 65.86 544.72C70.67 547.08 72.75 547.49 80 547.49C93.72 547.5 97.94 544.72 115 524.5C130.85 505.72 143.18 481.69 155.5 445.57C158.89 435.65 159.19 433.9 158.79 426.57C158.1 413.99 155.37 409.42 138.44 392.53C124.11 378.23 117.89 370.26 113.16 360.17C110.93 355.43 110.5 353.11 110.5 346C110.5 334.57 113.45 328.48 124.18 317.76C130.42 311.52 132 309.35 132 306.99C132 305.36 127.56 292.2 122.13 277.76C105.48 233.47 98.51 210.43 93.81 184.09C91.89 173.34 91.56 167.92 91.53 147C91.5 119.76 92.91 109.35 99.16 90.67C113.7 47.25 147.25 18.11 197.32 5.42C237.93 -4.88 276.32 -0.1 311.21 19.59C349.04 40.93 369.13 67.82 377.06 107.7C379.8 121.49 380.85 153.12 379.05 167.66C377.1 183.46 373.08 206.66 370.33 217.99C367.83 228.28 357.3 258.04 345.13 289.19C341.76 297.82 339 305.85 339 307.04C339 308.42 341.98 312.12 347.31 317.35C358.58 328.41 360.47 332.44 360.49 345.5C360.5 354.48 360.21 356.09 357.65 361.31C354.4 367.92 346.91 377.63 335.5 390C320.2 406.58 315.47 416.9 315.54 433.5C315.58 442.9 315.91 444.46 320.95 459.39C334.9 500.7 354.89 528.91 378.51 540.64C387.67 545.18 388.81 545.5 395.91 545.48C405.07 545.45 409.4 543.49 416.09 536.34C422.92 529.04 426.36 521.09 426.41 512.5C426.46 504.18 424.3 499.31 418.07 493.68C414.64 490.58 413.28 490 409.47 490C403.41 490 398.8 492.07 395.77 496.14C392.28 500.84 390.99 505.23 390.3 514.75C389.92 519.95 389.28 523 388.55 523C386.48 523 380.14 515.6 377.86 510.5C376.2 506.82 375.62 503.65 375.64 498.5C375.77 470.36 402.02 450.38 429.47 457.53C438.08 459.78 444.41 463.61 450.83 470.48C462.38 482.83 470 503.39 470 522.23C470 557.08 445.88 587.46 411.04 596.49C407.49 597.41 398.04 598.56 390.04 599.05C373.54 600.07 313.33 600.02 293 598.98ZM198 366.59C198 364.77 194.39 360.79 183.34 350.47C175.27 342.93 167.1 336.1 165.17 335.3C154.15 330.69 142 337.72 142 348.7C142 353.16 146.57 361.01 150.76 363.76C153.16 365.33 179.79 368.58 192.75 368.88C197.67 368.99 198 368.85 198 366.59ZM315.5 366.88C325.14 364.21 329.77 357.05 329.15 345.74C329.06 344.14 327.56 341.4 325.59 339.25C322.28 335.64 321.93 335.51 314.34 335.18L306.5 334.83L291.5 348.27C274.31 363.66 272.56 365.48 273.46 366.94C274.36 368.39 310.23 368.34 315.5 366.88ZM145.45 234.08C145.76 233.58 144.47 225.14 142.58 215.33C136.66 184.53 133.39 151.51 134.52 134C135.8 114.29 140.31 95.25 146.7 82.62C148.86 78.35 148.98 77.56 147.71 76.28C146.44 75.01 145.43 76.18 139.6 85.66C128.51 103.73 124 121.81 124 148.3C124 165.1 125.69 178.66 130.06 197C133.91 213.1 135.41 217.8 139.75 227.25C143.2 234.75 144.25 236.02 145.45 234.08Z"
      />
    </svg>
  )
}

export function BackgroundGlows(): React.JSX.Element {
  return (
    <>
      <div
        style={{
          position: 'absolute',
          top: '-60%',
          right: '-20%',
          width: 300,
          height: 300,
          background: 'radial-gradient(circle, rgba(20, 71, 230, 0.08) 0%, transparent 70%)',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-40%',
          left: '-10%',
          width: 250,
          height: 250,
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.05) 0%, transparent 70%)',
          pointerEvents: 'none'
        }}
      />
    </>
  )
}

export function CardFooter(props: {
  summary: { inputTokens: number; outputTokens: number }
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  return (
    <div
      style={{
        display: 'table',
        width: '100%',
        marginTop: 16,
        paddingTop: 12,
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        position: 'relative',
        zIndex: 1
      }}
    >
      <div style={{ display: 'table-cell', verticalAlign: 'middle' }}>
        <span style={{ fontSize: 12, color: '#888' }}>
          <strong style={{ color: '#ccc' }}>
            {formatTokens(props.summary.inputTokens, intlLocale)}
          </strong>{' '}
          {t('auto.components.stats.share.card.utils.5d66fdd7c2', 'input')}
        </span>
        <span style={{ fontSize: 12, color: '#888', marginLeft: 16 }}>
          <strong style={{ color: '#ccc' }}>
            {formatTokens(props.summary.outputTokens, intlLocale)}
          </strong>{' '}
          {t('auto.components.stats.share.card.utils.d864fc5f98', 'output')}
        </span>
      </div>
      <div style={{ display: 'table-cell', verticalAlign: 'middle', textAlign: 'right' }}>
        <span style={{ display: 'inline-block', verticalAlign: 'middle' }}>
          <GitHubIcon
            width={13}
            height={13}
            fill="#888"
            style={{ opacity: 0.6, verticalAlign: 'middle' }}
          />
        </span>
        <span
          style={{
            fontSize: 11,
            color: '#888',
            letterSpacing: 0.2,
            verticalAlign: 'middle',
            marginLeft: 5
          }}
        >
          {PRODUCT_REPOSITORY_LABEL}
        </span>
      </div>
    </div>
  )
}
