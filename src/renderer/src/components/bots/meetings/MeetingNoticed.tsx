// What a colleague picked up in a running call (decisions, actions, open questions), and what it
// looked up about the call as it joined. Both are glanceable lists beside the live transcript.
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { MeetingNoticed as Noticed } from '../../../../../shared/octotek/meetings'
import { MeetingSectionLabel } from './MeetingRow'

function Group({ title, items }: { title: string; items: string[] }): React.JSX.Element | null {
  if (items.length === 0) {
    return null
  }
  return (
    <div className="flex flex-col gap-1">
      <MeetingSectionLabel>{title}</MeetingSectionLabel>
      <ul className="flex list-disc flex-col gap-0.5 pl-4 text-xs leading-relaxed">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export function MeetingNoticed({
  name,
  noticed
}: {
  name: string
  noticed: Noticed | null
}): React.JSX.Element | null {
  const t = useTranslate()
  if (
    !noticed ||
    noticed.decisions.length + noticed.actionItems.length + noticed.openQuestions.length === 0
  ) {
    return null
  }
  return (
    <section
      className="flex flex-col gap-2 border-b border-border bg-muted/40 px-3 py-2.5"
      aria-live="polite"
      aria-label={t('bots.meetings.noticedLabel', 'Noticed by {{name}}', { name })}
    >
      <p className="text-xs font-medium">
        {t('bots.meetings.noticedTitle', '{{name}} noticed so far', { name })}
      </p>
      <Group title={t('bots.meetings.decisions', 'Decisions')} items={noticed.decisions} />
      <Group
        title={t('bots.meetings.actionItems', 'Action items')}
        items={noticed.actionItems.map((item) =>
          item.owner && item.owner !== 'Unassigned' ? `${item.task} (${item.owner})` : item.task
        )}
      />
      <Group
        title={t('bots.meetings.openQuestions', 'Open questions')}
        items={noticed.openQuestions}
      />
    </section>
  )
}

/** What each colleague looked up about the call (calendar, people, topic) when it joined. */
export function MeetingBriefs({
  briefs,
  nameOf
}: {
  briefs: { botId: string; text: string }[]
  nameOf: (botId: string) => string
}): React.JSX.Element | null {
  const t = useTranslate()
  const [open, setOpen] = useState(true)
  if (briefs.length === 0) {
    return null
  }
  return (
    <section className="flex flex-col gap-1.5">
      <button
        type="button"
        className="flex items-center gap-1 self-start text-2xs font-semibold tracking-wider text-muted-foreground uppercase hover:text-foreground"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        {t('bots.meetings.briefTitle', 'Brief for this call')}
      </button>
      {open
        ? briefs.map((brief) => (
            <div key={brief.botId} className="flex flex-col gap-0.5">
              {briefs.length > 1 ? (
                <p className="text-xs font-medium">{nameOf(brief.botId)}</p>
              ) : null}
              <p className="text-xs leading-relaxed whitespace-pre-wrap">{brief.text}</p>
            </div>
          ))
        : null}
    </section>
  )
}
