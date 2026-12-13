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
    <svg className="mp-orca-logo" viewBox="0 0 770 811" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M179.241 0.464662C184.075 0.142922 189.813 0.106039 194.685 0.0589053L393.1 0.0698289L483.631 0.0466059C527.732 0.0390918 569.517 -1.33394 612.225 11.3908C645.799 21.5355 676.716 40.1896 701.389 65.1111C758.408 122.692 770.512 198.329 769.822 275.948C769.228 342.205 773.292 396.382 745.654 458.346C734.854 482.739 719.669 504.947 700.85 523.855C637.301 587.294 566.163 586.249 483.945 586.29L367.121 586.311L289.76 586.283C274.968 586.283 260.196 586.277 245.427 586.659C204.717 587.725 208.254 617.966 208.269 648.951L208.341 704.323C208.383 724.433 209.497 746.702 204.846 766.055C197.609 796.166 170.971 809.172 141.979 809.691C129.058 810.77 113.132 809.547 100.624 810.128C45.1206 812.71 0.848961 804.13 0.213679 737.952C0.0879885 724.843 0.0258295 707.547 0.0374422 693.448L0.0449678 617.351L0.0244548 382.687L0.0374422 246.037C0.00875206 222.136 -0.138788 198.301 0.447994 174.575C2.11544 107.19 33.7258 43.9589 97.9078 16.359C125.337 4.56394 149.896 1.48316 179.241 0.464662ZM232.704 161.627C243.928 160.536 272.475 161.312 284.816 161.316L389.972 161.36L494.527 161.336C526.27 161.332 566.566 156.803 592.483 177.388C617.245 197.06 615.749 229.427 615.674 258.022C615.647 270.639 615.661 283.216 615.667 295.812L615.688 338.869C615.688 354.341 616.173 369.094 612.996 384.386C610.558 396.478 605.216 407.797 597.422 417.36C583.111 434.677 566.027 439.335 544.721 441.296C521.236 442.539 494.95 441.965 471.192 441.965H350.132L272.272 441.958C253.878 441.952 235.256 442.648 216.992 440.073C182.332 435.182 161.836 409.067 160.489 374.839C159.465 347.551 159.758 320.387 159.916 293.009C160.064 267.338 158.526 239.961 162.163 214.532C163.645 204.174 169.294 192.18 176.187 184.288C191.537 166.71 210.584 162.983 232.704 161.627ZM292.623 326.207C319.017 324.373 343.037 339.755 348.509 366.233C351.536 380.879 327.825 374.114 320.772 373.127C315.01 372.323 309.206 371.85 303.389 371.711C285.768 371.418 270.541 373.66 253.193 375.632C251.813 375.789 249.584 374.853 248.627 373.944C241.459 367.123 251.406 352.078 255.987 345.919C265.206 334.303 278.051 327.838 292.623 326.207ZM473.972 326.194C486.985 325.457 498.188 327.558 509.179 335.256C519.227 342.565 527.698 353.404 529.993 365.824C530.949 370.983 528.142 375.763 522.547 375.638C516.365 375.498 509.937 374.107 503.762 373.213C497.546 372.346 491.282 371.838 485.004 371.691C473.05 371.606 456.942 372.051 445.125 374.629C418.607 380.412 427.378 358.873 437.317 345.905C445.986 334.585 459.429 327.866 473.972 326.194Z"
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
