// OctoTEK: the role badge's color, picked in the bot's settings card. Auto follows the role.
import { Check, Palette } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { Bot } from '../../../../shared/bot-types'
import {
  autoBotRoleColor,
  BOT_ROLE_COLORS,
  type BotRoleColor
} from '../../../../shared/branding/octotek-bot-role'
import type { BotUpdateParams } from '../../../../shared/rpc-contract/bots-params'
import type { BotRole } from './BotRoleBadge'

function colorName(t: ReturnType<typeof useTranslate>, color: BotRoleColor): string {
  const names: Record<BotRoleColor, string> = {
    pink: t('octotek.role.color.pink', 'OctoTEK pink'),
    orange: t('octotek.role.color.orange', 'Orange'),
    amber: t('octotek.role.color.amber', 'Amber'),
    green: t('octotek.role.color.green', 'Green'),
    teal: t('octotek.role.color.teal', 'Teal'),
    blue: t('octotek.role.color.blue', 'Blue'),
    violet: t('octotek.role.color.violet', 'Violet'),
    slate: t('octotek.role.color.slate', 'Slate')
  }
  return names[color]
}

function Swatch({
  color,
  label,
  selected,
  onPick
}: {
  color: BotRoleColor
  label: string
  selected: boolean
  onPick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      title={label}
      data-octotek-role-swatch={color}
      onClick={onPick}
      className={cn(
        'flex size-5 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected && 'ring-2 ring-foreground/60 ring-offset-1 ring-offset-background'
      )}
    >
      {selected ? <Check className="size-3 text-white" aria-hidden /> : null}
    </button>
  )
}

export function BotRoleColorPicker({
  bot,
  role,
  update
}: {
  bot: Bot
  role: BotRole
  update: (updates: BotUpdateParams['updates']) => Promise<Bot | null>
}): React.JSX.Element {
  const t = useTranslate()
  const title = t('octotek.role.colorTitle', 'Badge color')
  const auto = autoBotRoleColor(role.label)
  const pick = (color: BotRoleColor | null): void => {
    if (color !== (bot.roleColor ?? null)) {
      void update({ roleColor: color })
    }
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={title}
          title={title}
          className="flex size-5 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Palette className="size-3" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2.5">
        <div className="mb-2 text-xs font-medium">{title}</div>
        <div role="radiogroup" aria-label={title} className="flex items-center gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={!bot.roleColor}
            onClick={() => pick(null)}
            className={cn(
              'flex h-5 items-center gap-1 rounded-full border border-border px-1.5 text-3xs outline-none focus-visible:ring-2 focus-visible:ring-ring',
              !bot.roleColor && 'border-foreground/60 text-foreground'
            )}
          >
            <span data-octotek-role-swatch={auto} className="size-2.5 rounded-full" aria-hidden />
            {t('octotek.role.colorAuto', 'Auto')}
          </button>
          {BOT_ROLE_COLORS.map((color) => (
            <Swatch
              key={color}
              color={color}
              label={colorName(t, color)}
              selected={bot.roleColor === color}
              onPick={() => pick(color)}
            />
          ))}
        </div>
        <div className="mt-2 text-3xs text-muted-foreground">
          {t('octotek.role.colorHint', 'Auto gives each role its own color.')}
        </div>
      </PopoverContent>
    </Popover>
  )
}
