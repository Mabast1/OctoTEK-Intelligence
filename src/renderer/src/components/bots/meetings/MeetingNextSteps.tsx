// After a call: one click to turn the notes into Jira issues, a Slack recap or a follow-up email.
// Jira and Slack go to the colleague's own chat as an unsent message, with its own connected apps;
// the email is drafted here to edit, copy or open in the mail app. Nothing is sent from this view.
import { useState } from 'react'
import { Copy, ListTodo, Loader2, Mail, MessageSquareText, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { copyClipboardText } from '@/lib/clipboard/copy-clipboard-text'
import { openBotHomeTab } from '@/lib/bot-home-open'
import type { Bot } from '../../../../../shared/bot-types'
import type {
  MeetingDetail,
  MeetingFollowUp,
  MeetingNotes
} from '../../../../../shared/octotek/meetings'
import { MeetingSectionLabel } from './MeetingRow'

const actionLine = (item: MeetingNotes['actionItems'][number]) =>
  `- ${item.task} (${[item.owner, item.due].filter(Boolean).join(', ')})`

/** The message put in the colleague's chat for Jira issues; it asks before creating anything. */
export function jiraDraft(title: string, notes: MeetingNotes): string {
  return [
    `From our call "${title}", create Jira issues for these action items. Show me the list with the project, assignee and due date you'd use, and wait for my OK before you create anything.`,
    '',
    ...notes.actionItems.map(actionLine)
  ].join('\n')
}

/** The message put in the colleague's chat for a Slack recap; it asks before posting. */
export function slackDraft(title: string, notes: MeetingNotes): string {
  const list = (heading: string, items: string[]) =>
    items.length ? ['', `${heading}:`, ...items.map((item) => `- ${item}`)] : []
  return [
    `Post a short recap of our call "${title}" to Slack. Ask me which channel, show me the message, and wait for my OK before posting.`,
    '',
    notes.summary,
    ...list('Decisions', notes.decisions),
    ...(notes.actionItems.length
      ? ['', 'Action items:', ...notes.actionItems.map(actionLine)]
      : []),
    ...list('Open questions', notes.openQuestions)
  ].join('\n')
}

export function MeetingNextSteps({
  bot,
  meeting,
  notes,
  when
}: {
  bot: Bot
  meeting: MeetingDetail
  notes: MeetingNotes
  when: string
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState<MeetingFollowUp | null>(null)
  const [writing, setWriting] = useState(false)

  const toChat = (text: string) => void openBotHomeTab(bot, { draft: text })

  const write = (fresh: boolean) => {
    setWriting(true)
    void window.api.orcaProfiles
      .meetingFollowUp(meeting.id, fresh, when)
      .then((answer) => {
        setWriting(false)
        if (answer.ok) {
          setDraft(answer.value)
        } else {
          toast.error(
            answer.error === 'no_notes_yet'
              ? t('bots.meetings.followUpNoNotes', 'The notes are not ready yet.')
              : t('bots.meetings.followUpFailed', 'The email could not be drafted. Try again.')
          )
        }
      })
      .catch(() => setWriting(false))
  }

  const copy = (value: MeetingFollowUp) =>
    void copyClipboardText({
      text: `Subject: ${value.subject}\n\n${value.body}`,
      failureMessage: t('bots.meetings.followUpCopyFailed', 'Could not copy. Try again.'),
      successMessage: t('bots.meetings.followUpCopied', 'Copied.')
    })

  return (
    <section className="flex flex-col gap-2">
      <MeetingSectionLabel>{t('bots.meetings.nextSteps', 'Next steps')}</MeetingSectionLabel>
      <div className="flex flex-wrap gap-1.5">
        <Button
          variant="outline"
          size="xs"
          disabled={notes.actionItems.length === 0}
          onClick={() => toChat(jiraDraft(meeting.title, notes))}
        >
          <ListTodo />
          {t('bots.meetings.toJira', 'Create Jira issues')}
        </Button>
        <Button
          variant="outline"
          size="xs"
          onClick={() => toChat(slackDraft(meeting.title, notes))}
        >
          <MessageSquareText />
          {t('bots.meetings.toSlack', 'Post recap to Slack')}
        </Button>
        <Button variant="outline" size="xs" disabled={writing} onClick={() => write(false)}>
          {writing && !draft ? <Loader2 className="animate-spin" /> : <Mail />}
          {t('bots.meetings.toEmail', 'Draft follow-up email')}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          'bots.meetings.nextStepsHelp',
          'Jira and Slack open in a chat with {{name}}, ready for you to send. It checks with you before creating or posting anything.',
          { name: bot.name }
        )}
      </p>
      {draft ? (
        <div className="flex flex-col gap-2 rounded-md border border-border p-2.5">
          {draft.to.length > 0 ? (
            <p className="truncate text-xs text-muted-foreground">
              {t('bots.meetings.followUpTo', 'To: {{people}}', { people: draft.to.join(', ') })}
            </p>
          ) : null}
          <Input
            aria-label={t('bots.meetings.followUpSubject', 'Subject')}
            className="h-7 text-xs"
            value={draft.subject}
            onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
          />
          <Textarea
            aria-label={t('bots.meetings.followUpBody', 'Email')}
            className="min-h-40 text-xs leading-relaxed"
            value={draft.body}
            onChange={(event) => setDraft({ ...draft, body: event.target.value })}
          />
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="default"
              size="xs"
              onClick={() =>
                void window.api.orcaProfiles.openMeetingMail({
                  to: draft.to,
                  subject: draft.subject,
                  body: draft.body
                })
              }
            >
              <Mail />
              {t('bots.meetings.followUpOpen', 'Open in mail app')}
            </Button>
            <Button variant="outline" size="xs" onClick={() => copy(draft)}>
              <Copy />
              {t('bots.meetings.followUpCopy', 'Copy')}
            </Button>
            <Button variant="ghost" size="xs" disabled={writing} onClick={() => write(true)}>
              {writing ? <Loader2 className="animate-spin" /> : <RotateCcw />}
              {t('bots.meetings.followUpAgain', 'Write again')}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
