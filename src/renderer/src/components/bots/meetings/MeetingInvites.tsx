// Invites: calendar invites waiting for the owner's OK, the colleague's invite address, and who may
// invite it.
import { useState } from 'react'
import { Check, Copy, Mail, X } from 'lucide-react'
import { toast } from 'sonner'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { Bot } from '../../../../../shared/bot-types'
import {
  isInvitePolicy,
  type ColleagueMeetingsStatus,
  type InvitePolicy,
  type MeetingSummary
} from '../../../../../shared/octotek/meetings'
import { MeetingSectionLabel, platformName } from './MeetingRow'
import { joinErrorText } from './meeting-errors'

type AvailableStatus = Extract<ColleagueMeetingsStatus, { available: true }>

function copyAddress(address: string, done: string): void {
  void window.api.ui
    .writeClipboardText(address)
    .then(() => toast.success(done))
    .catch(() => undefined)
}

/** A calendar invite from someone outside the invite policy, waiting for the owner. */
export function ApprovalCard({
  meeting,
  onChanged
}: {
  meeting: MeetingSummary
  onChanged: (meeting: MeetingSummary) => void
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const [busy, setBusy] = useState(false)
  const act = (action: 'approveMeeting' | 'declineMeeting') => {
    setBusy(true)
    void window.api.orcaProfiles[action](meeting.id)
      .then((answer) => {
        setBusy(false)
        if (answer.ok) {
          onChanged(answer.value)
        } else {
          toast.error(joinErrorText(answer.error, t))
        }
      })
      .catch(() => setBusy(false))
  }
  const when = new Date(meeting.start).toLocaleString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })
  const from = meeting.organizer?.name || meeting.invite?.from || meeting.organizer?.email || ''
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-[color-mix(in_srgb,var(--octotek-pink)_40%,transparent)] bg-[color-mix(in_srgb,var(--octotek-pink)_6%,transparent)] px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium">{meeting.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {platformName(meeting.platform, t)}
        </p>
        <p className="text-xs text-muted-foreground">
          {t('bots.meetings.invitedBy', '{{when}} · invited by {{from}}', { when, from })}
        </p>
        {meeting.problem ? (
          <p className="mt-1 text-xs text-muted-foreground">{meeting.problem}</p>
        ) : null}
      </div>
      <div className="flex gap-1.5">
        <Button size="xs" disabled={busy} onClick={() => act('approveMeeting')}>
          <Check />
          {t('bots.meetings.approve', 'Let it join')}
        </Button>
        <Button size="xs" variant="ghost" disabled={busy} onClick={() => act('declineMeeting')}>
          <X />
          {t('bots.meetings.decline', 'Decline')}
        </Button>
      </div>
    </div>
  )
}

/** One line under the join box: the address to put on a calendar invite. */
export function InviteAddressLine({ status }: { status: AvailableStatus }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Mail className="size-3.5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        {t('bots.meetings.orInvite', 'Or invite')}{' '}
        <span className="font-mono text-foreground">{status.address}</span>
      </span>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t('bots.meetings.copyAddress', 'Copy address')}
        onClick={() => copyAddress(status.address, t('bots.meetings.copied', 'Address copied.'))}
      >
        <Copy />
      </Button>
    </div>
  )
}

export function InviteAddress({
  bot,
  status,
  onStatus
}: {
  bot: Bot
  status: AvailableStatus
  onStatus: (status: ColleagueMeetingsStatus) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [saving, setSaving] = useState(false)
  const setPolicy = (invitePolicy: InvitePolicy) => {
    setSaving(true)
    void window.api.orcaProfiles
      .saveColleagueMeetings(bot.id, { invitePolicy })
      .then((next) => {
        setSaving(false)
        onStatus(next)
      })
      .catch(() => setSaving(false))
  }
  return (
    <section className="flex flex-col gap-2">
      <MeetingSectionLabel>{t('bots.meetings.inviteTitle', 'Invite by email')}</MeetingSectionLabel>
      <p className="text-xs text-muted-foreground">
        {t(
          'bots.meetings.inviteHelp',
          'Add this address to a calendar invite and {{name}} joins on time, with its name and picture.',
          { name: bot.name }
        )}
      </p>
      <div className="flex items-center gap-1 rounded-md border border-border bg-muted/40 py-1 pr-1 pl-2.5">
        <span className="min-w-0 flex-1 font-mono text-xs [overflow-wrap:anywhere]">
          {status.address.split('@')[0]}
          <wbr />@{status.address.split('@')[1]}
        </span>
        <Button
          variant="ghost"
          size="xs"
          aria-label={t('bots.meetings.copyAddress', 'Copy address')}
          onClick={() => copyAddress(status.address, t('bots.meetings.copied', 'Address copied.'))}
        >
          <Copy />
          {t('bots.meetings.copy', 'Copy')}
        </Button>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs">{t('bots.meetings.whoCanInvite', 'Who can invite it')}</span>
        <Select
          value={status.invitePolicy}
          onValueChange={(value) => {
            if (isInvitePolicy(value)) {
              setPolicy(value)
            }
          }}
          disabled={saving}
        >
          <SelectTrigger size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="me">{t('bots.meetings.policy.me', 'Only me')}</SelectItem>
            <SelectItem value="my_domain">
              {t('bots.meetings.policy.domain', 'People at my company')}
            </SelectItem>
            <SelectItem value="anyone">{t('bots.meetings.policy.anyone', 'Anyone')}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <p className="text-2xs text-muted-foreground">
        {t(
          'bots.meetings.policyHelpCalls',
          'Invites from anyone else wait for your OK in the Calls tab before {{name}} joins.',
          { name: bot.name }
        )}
      </p>
    </section>
  )
}
