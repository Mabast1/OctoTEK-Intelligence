// A colleague's emoji under the person's message, the way a teammate reacts in Slack.
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useNativeChatMessageReactions } from './native-chat-reactions-context'

const CHECKING = '👀'

export function NativeChatMessageReactions({
  messageId
}: {
  messageId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const { emoji, checking } = useNativeChatMessageReactions(messageId)
  // Its own pick replaces the 👀 once it has one, as Slack's swaps 👀 for ✅.
  const shown = emoji.length > 0 ? emoji : checking ? [CHECKING] : []
  if (shown.length === 0) {
    return null
  }
  return (
    <div
      data-native-chat-find-skip
      className="relative -mt-2.5 mr-3 flex select-none items-center justify-end gap-1"
      aria-live="polite"
    >
      {shown.map((each) => {
        const label =
          each === CHECKING && emoji.length === 0
            ? t('components.native-chat.reactions.checking', 'Looking into it')
            : t('components.native-chat.reactions.reacted', 'Reacted {{emoji}}', { emoji: each })
        return (
          <span
            key={each}
            role="img"
            aria-label={label}
            title={label}
            className={cn(
              'inline-flex h-6 min-w-8 items-center justify-center rounded-full border border-chat-user-border bg-chat-user-surface px-2 text-sm leading-none ring-2 ring-chat-pane',
              'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-75 motion-safe:duration-200',
              each === CHECKING && emoji.length === 0 && 'motion-safe:animate-pulse'
            )}
          >
            {each}
          </span>
        )
      })}
    </div>
  )
}
