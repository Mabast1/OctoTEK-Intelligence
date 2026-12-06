import { cn } from '../../../lib/class-names'
import { useTranslate } from '@/i18n/use-translate'

type AgentIndicator = 'waiting' | 'done' | 'working' | 'idle'

type JumpBackInRowProps = {
  className?: string
  indicator: AgentIndicator
  name: string
  status: string
  desktop: string
  time: string
}

const AGENT_DOT: Record<Exclude<AgentIndicator, 'working'>, string> = {
  waiting: 'is-red',
  done: 'is-green',
  idle: 'is-muted'
}

// Waiting and done ask something of the user, so only they tint the status word (mobile parity).
const STATUS_TONE: Partial<Record<AgentIndicator, string>> = {
  waiting: 'is-waiting',
  done: 'is-done'
}

export function HomeSlide({ tapping }: { tapping: boolean }): React.JSX.Element {
  const t = useTranslate()
  const macbookPro = t('auto.components.mobile.slides.HomeSlide.19c212e25e', 'MacBook Pro')
  return (
    <div className="mp-device-screen">
      <div className="mp-app-topbar">
        <div className="mp-app-brand">
          <OrcaLogo />
          <span className="mp-app-brand-name">
            {t('auto.components.mobile.slides.HomeSlide.5d94e8ddcc', 'Orca')}
          </span>
        </div>
        <button
          type="button"
          className="mp-icon-button"
          aria-label={t('auto.components.mobile.slides.HomeSlide.af761a0c0d', 'Settings')}
        >
          <SettingsIcon />
        </button>
      </div>

      <div className="mp-scroll-region">
        <div className="mp-home-heading is-first">
          {t('auto.components.mobile.slides.HomeSlide.dc1f3f5535', 'Jump back in')}
        </div>
        <div className="mp-home-group">
          <JumpBackInRow
            indicator="waiting"
            name="fix-auth-redirect"
            status={t('auto.components.mobile.slides.HomeSlide.c2a0215163', 'Waiting for input')}
            desktop={macbookPro}
            time={t('auto.components.mobile.slides.HomeSlide.0c14dac908', '2m')}
          />
          <JumpBackInRow
            className="is-tall-only"
            indicator="working"
            name="relay-reconnect-backoff"
            status={t('auto.components.mobile.slides.HomeSlide.609517273b', 'Working')}
            desktop={macbookPro}
            time={t('auto.components.mobile.slides.HomeSlide.005afbad3d', 'now')}
          />
        </div>

        <div className="mp-home-heading">
          {t('auto.components.mobile.slides.HomeSlide.2f1a1d10c4', 'Desktops')}
        </div>
        <div className="mp-home-group">
          {/* The carousel's next slide is this desktop's worktree list, so the tap lands here. */}
          <div className={cn('mp-home-row', tapping && 'is-tapping')}>
            <div className="mp-home-status">
              <span className="mp-status-dot is-green" />
            </div>
            <div className="mp-home-text">
              <div className="mp-home-title">{macbookPro}</div>
              <div className="mp-home-subtitle">
                {t('auto.components.mobile.slides.HomeSlide.04a94cadee', '40 worktrees · 5 active')}
              </div>
            </div>
            <div className="mp-home-trailing">
              <ChevronIcon />
            </div>
          </div>
          <div className="mp-home-row is-tall-only">
            <div className="mp-home-status">
              <span className="mp-status-dot is-muted" />
            </div>
            <div className="mp-home-text">
              <div className="mp-home-title">
                {t('auto.components.mobile.slides.HomeSlide.b5308d5e2c', 'M1 Mini')}
              </div>
              <div className="mp-home-subtitle">
                {t('auto.components.mobile.slides.HomeSlide.cf3f98fa3f', 'Disconnected')}
              </div>
            </div>
            <div className="mp-home-trailing">
              <ChevronIcon />
            </div>
          </div>
          <div className="mp-home-action-row is-tall-only">
            <PlusIcon />
            {t('auto.components.mobile.slides.HomeSlide.aefd110ea5', 'Pair a desktop')}
          </div>
        </div>

        <HomeSectionRow
          icon={<ListTodoIcon />}
          title={t('auto.components.mobile.slides.HomeSlide.a4c3f7b7aa', 'Tasks')}
          subtitle={t(
            'auto.components.mobile.slides.HomeSlide.aa44b4a6b2',
            'Browse your issues and reviews'
          )}
        />
        <HomeSectionRow
          icon={<CalendarClockIcon />}
          title={t('auto.components.mobile.slides.HomeSlide.eda5c8d01b', 'Automations')}
          subtitle={t(
            'auto.components.mobile.slides.HomeSlide.cd2ad5b641',
            'Schedule agent work and view runs'
          )}
        />
      </div>

      <div className="mp-home-bottom-bar">
        <div className="mp-home-bar-button is-primary">
          <PlusIcon />
          <span>{t('auto.components.mobile.slides.HomeSlide.d08ee9c466', 'New workspace')}</span>
        </div>
      </div>
    </div>
  )
}

function JumpBackInRow({
  className,
  indicator,
  name,
  status,
  desktop,
  time
}: JumpBackInRowProps): React.JSX.Element {
  return (
    <div className={cn('mp-home-row', className)}>
      <div className="mp-home-status">
        {indicator === 'working' ? (
          <div className="mp-wl-spinner" />
        ) : (
          <div className={cn('mp-wl-dot', AGENT_DOT[indicator])} />
        )}
      </div>
      <div className="mp-home-text">
        <div className="mp-home-title">{name}</div>
        <div className="mp-home-subtitle">
          <span className={STATUS_TONE[indicator]}>{status}</span> · {desktop}
        </div>
      </div>
      <div className="mp-home-trailing">
        {time}
        <ChevronIcon />
      </div>
    </div>
  )
}

// Phone Home's Tasks and Automations sections: a heading over a one-row group.
function HomeSectionRow({
  icon,
  title,
  subtitle
}: {
  icon: React.JSX.Element
  title: string
  subtitle: string
}): React.JSX.Element {
  return (
    <>
      <div className="mp-home-heading">{title}</div>
      <div className="mp-home-group">
        <div className="mp-home-row">
          <div className="mp-home-status">{icon}</div>
          <div className="mp-home-text">
            <div className="mp-home-title">{title}</div>
            <div className="mp-home-subtitle">{subtitle}</div>
          </div>
          <div className="mp-home-trailing">
            <ChevronIcon />
          </div>
        </div>
      </div>
    </>
  )
}

function OrcaLogo(): React.JSX.Element {
  return (
    <svg className="mp-orca-logo" viewBox="0 0 470 600" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M293 598.98C277.1 598.17 272.24 597.08 261.5 591.95C248.03 585.5 238.7 576.29 232.32 563.13C219.72 537.14 227.31 506.06 248.72 496C258.67 491.32 266.76 492.36 272.38 499.04C276.08 503.44 275.77 507.38 271 516.38C268.8 520.53 267 525.05 267 526.43C267 530.04 272.44 535.8 276.58 536.58C285.53 538.26 292.77 533.3 298.61 521.47C303.17 512.25 304.19 501.46 301.61 489.85C296.09 465.03 280.76 453 254.66 453C235.19 453 217.7 462.01 202.57 479.82C195.2 488.5 192.28 493.36 173.31 528.5C165.89 542.25 156.95 557.83 153.44 563.12C137.52 587.13 116.22 599 89.01 599C64.07 599 43.19 590.09 24.53 571.5C14.24 561.24 9.65 554.65 5.33 543.96C-5.15 518.03 0.83 487.37 19.74 470.01C31.9 458.85 48.08 453.58 63.36 455.81C73.51 457.29 84.32 462.27 89.93 468.04C97.38 475.72 103.13 492.09 101.49 500.93C100.69 505.24 95.53 515.21 92.83 517.65C91.15 519.17 90.75 519.22 89.95 517.96C89.45 517.16 89.02 515.7 89.02 514.72C88.99 511.57 85.99 505.6 82.7 502.13C72.5 491.38 54.78 493.11 48.22 505.5C47.25 507.34 46.63 511.01 46.62 515C46.59 526.91 54.53 539.17 65.86 544.72C70.67 547.08 72.75 547.49 80 547.49C93.72 547.5 97.94 544.72 115 524.5C130.85 505.72 143.18 481.69 155.5 445.57C158.89 435.65 159.19 433.9 158.79 426.57C158.1 413.99 155.37 409.42 138.44 392.53C124.11 378.23 117.89 370.26 113.16 360.17C110.93 355.43 110.5 353.11 110.5 346C110.5 334.57 113.45 328.48 124.18 317.76C130.42 311.52 132 309.35 132 306.99C132 305.36 127.56 292.2 122.13 277.76C105.48 233.47 98.51 210.43 93.81 184.09C91.89 173.34 91.56 167.92 91.53 147C91.5 119.76 92.91 109.35 99.16 90.67C113.7 47.25 147.25 18.11 197.32 5.42C237.93 -4.88 276.32 -0.1 311.21 19.59C349.04 40.93 369.13 67.82 377.06 107.7C379.8 121.49 380.85 153.12 379.05 167.66C377.1 183.46 373.08 206.66 370.33 217.99C367.83 228.28 357.3 258.04 345.13 289.19C341.76 297.82 339 305.85 339 307.04C339 308.42 341.98 312.12 347.31 317.35C358.58 328.41 360.47 332.44 360.49 345.5C360.5 354.48 360.21 356.09 357.65 361.31C354.4 367.92 346.91 377.63 335.5 390C320.2 406.58 315.47 416.9 315.54 433.5C315.58 442.9 315.91 444.46 320.95 459.39C334.9 500.7 354.89 528.91 378.51 540.64C387.67 545.18 388.81 545.5 395.91 545.48C405.07 545.45 409.4 543.49 416.09 536.34C422.92 529.04 426.36 521.09 426.41 512.5C426.46 504.18 424.3 499.31 418.07 493.68C414.64 490.58 413.28 490 409.47 490C403.41 490 398.8 492.07 395.77 496.14C392.28 500.84 390.99 505.23 390.3 514.75C389.92 519.95 389.28 523 388.55 523C386.48 523 380.14 515.6 377.86 510.5C376.2 506.82 375.62 503.65 375.64 498.5C375.77 470.36 402.02 450.38 429.47 457.53C438.08 459.78 444.41 463.61 450.83 470.48C462.38 482.83 470 503.39 470 522.23C470 557.08 445.88 587.46 411.04 596.49C407.49 597.41 398.04 598.56 390.04 599.05C373.54 600.07 313.33 600.02 293 598.98ZM198 366.59C198 364.77 194.39 360.79 183.34 350.47C175.27 342.93 167.1 336.1 165.17 335.3C154.15 330.69 142 337.72 142 348.7C142 353.16 146.57 361.01 150.76 363.76C153.16 365.33 179.79 368.58 192.75 368.88C197.67 368.99 198 368.85 198 366.59ZM315.5 366.88C325.14 364.21 329.77 357.05 329.15 345.74C329.06 344.14 327.56 341.4 325.59 339.25C322.28 335.64 321.93 335.51 314.34 335.18L306.5 334.83L291.5 348.27C274.31 363.66 272.56 365.48 273.46 366.94C274.36 368.39 310.23 368.34 315.5 366.88ZM145.45 234.08C145.76 233.58 144.47 225.14 142.58 215.33C136.66 184.53 133.39 151.51 134.52 134C135.8 114.29 140.31 95.25 146.7 82.62C148.86 78.35 148.98 77.56 147.71 76.28C146.44 75.01 145.43 76.18 139.6 85.66C128.51 103.73 124 121.81 124 148.3C124 165.1 125.69 178.66 130.06 197C133.91 213.1 135.41 217.8 139.75 227.25C143.2 234.75 144.25 236.02 145.45 234.08Z"
      />
    </svg>
  )
}

function SettingsIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  )
}

function ChevronIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

function ListTodoIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <rect x="3" y="5" width="6" height="6" rx="1" />
      <path d="m3 17 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 12h8" />
      <path d="M13 18h8" />
    </svg>
  )
}

function CalendarClockIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h5" />
      <path d="M17.5 17.5 16 16.3V14" />
      <circle cx="16" cy="16" r="6" />
    </svg>
  )
}

function PlusIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  )
}
