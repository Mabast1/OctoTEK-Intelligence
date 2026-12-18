// A colleague's Meetings tab: a call in progress with its live transcript, an invite waiting for the
// owner's OK, an upcoming call, past notes; and one meeting's notes opened.
import { useAppStore } from '@/store'
import { makeFolderWorkspace } from '@/store/folder-workspaces/folder-workspace.test-fixture'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { fixtureCos } from '../../../component-fixtures/fixture-bot-panel'
import { stubBots } from '../../../component-fixtures/fixture-bots'
import { mascotAvatar } from '../../../../../shared/bot-avatar'
import type { Bot } from '../../../../../shared/bot-types'
import type {
  ColleagueMeetingsStatus,
  MeetingDetail,
  MeetingSummary
} from '../../../../../shared/octotek/meetings'
import { folderWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import BotMeetingsPanel from './BotMeetingsPanel'

const HOUR = 3600_000
const now = Date.now()
const nova: Bot = { ...fixtureCos, id: 'bot-nova', name: 'Nova', avatar: mascotAvatar('D1') }

const base = (id: string, title: string, extra: Partial<MeetingSummary>): MeetingSummary => ({
  id,
  title,
  platform: 'google_meet',
  url: 'https://meet.google.com/abc-defg-hij',
  start: now,
  source: 'invite',
  attendees: [],
  colleagues: [{ botId: nova.id, state: 'scheduled', primary: true }],
  state: 'scheduled',
  people: [],
  transcriptLines: 0,
  createdAt: now,
  updatedAt: now,
  ...extra
})

const live = base('m-live', 'Design review: onboarding', {
  platform: 'zoom',
  url: 'https://zoom.us/j/123456789',
  start: now - 12 * 60_000,
  state: 'in_call',
  colleagues: [{ botId: nova.id, state: 'in_call', primary: true, joinedAt: now - 11 * 60_000 }],
  people: ['Sam Lee', 'Priya Shah']
})
const approval = base('m-ask', 'Vendor intro with Globex', {
  platform: 'microsoft_teams',
  start: now + 26 * HOUR,
  state: 'needs_approval',
  invite: { from: 'dana@globex.co' },
  organizer: { email: 'dana@globex.co', name: 'Dana Kim' }
})
const upcoming = base('m-next', 'Weekly product sync', { start: now + 3 * HOUR })
const past = base('m-past', 'Q1 roadmap planning', {
  start: now - 26 * HOUR,
  state: 'ready',
  hasNotes: true,
  colleagues: [{ botId: nova.id, state: 'left', primary: true }],
  people: ['Sam Lee', 'Priya Shah', 'Ben Cole'],
  transcriptLines: 84
})
const failed = base('m-fail', 'Customer check-in', {
  platform: 'zoom',
  start: now - 50 * HOUR,
  state: 'failed',
  colleagues: [
    {
      botId: nova.id,
      state: 'failed',
      primary: true,
      detail: 'Nobody let it in from the waiting room.'
    }
  ]
})

const status: ColleagueMeetingsStatus = {
  available: true,
  address: 'nova.sam-lee@meet.pintella.ai',
  invitePolicy: 'my_domain',
  joinMessage: '',
  voiceId: null,
  speaking: 'addressed',
  answers: 'owner',
  meetings: [live, approval, upcoming, past, failed]
}

const details: Record<string, MeetingDetail> = {
  'm-live': {
    ...live,
    transcript: [
      {
        seq: 0,
        speaker: 'Sam Lee',
        speakerId: '1',
        start: 4,
        end: 11,
        text: 'Thanks for joining. Today we decide the first screen of onboarding.'
      },
      {
        seq: 1,
        speaker: 'Priya Shah',
        speakerId: '2',
        start: 13,
        end: 25,
        text: 'I tested both versions with five people. The shorter one won, four to one.'
      },
      {
        seq: 2,
        speaker: 'Sam Lee',
        speakerId: '1',
        start: 27,
        end: 34,
        text: 'Great. Then we ship the short version and keep the tour optional. Nova, anything we missed?'
      },
      {
        seq: 3,
        speaker: 'Nova',
        speakerId: 'colleague:bot-nova',
        start: 35,
        end: 35,
        text: "Just one thing: Priya's test had no one on mobile, so it's worth one quick phone check before Friday."
      }
    ]
  },
  'm-past': {
    ...past,
    notes: {
      summary:
        'The team agreed on three Q1 themes: faster onboarding, Slack and Jira connectors, and meeting notes. Priya owns the onboarding work; Ben owns connectors.',
      decisions: ['Ship the short onboarding flow first', 'Move the billing revamp to Q2'],
      actionItems: [
        { task: 'Draft the onboarding spec', owner: 'Priya', due: 'Friday' },
        { task: 'Estimate the Jira connector', owner: 'Ben', due: 'next sync' }
      ],
      openQuestions: ['Do we need SSO for the pilot customers?'],
      highlights: []
    },
    transcript: []
  }
}

function setup(): void {
  stubBots([nova])
  Reflect.set(window.api, 'orcaProfiles', {
    ...window.api.orcaProfiles,
    meetingsStatus: async () => status,
    meetingDetail: async (id: string) =>
      details[id] ? { ok: true, value: details[id] } : { ok: false, error: 'not_found' },
    watchMeetings: async () => undefined,
    setMeetingCharacter: async () => false,
    previewMeetingVoice: async () => ({ ok: false, error: 'voice_not_configured' }),
    onMeetingEvent: () => () => {}
  })
  useAppStore.setState({
    folderWorkspaces: [
      makeFolderWorkspace({
        id: nova.folderWorkspaceId,
        name: nova.name,
        folderPath: '/Users/sam/.orca/bots/nova',
        executionHostId: 'local'
      })
    ]
  })
  useAppStore.getState().setActiveWorktree(folderWorkspaceKey(nova.folderWorkspaceId), 'local')
}

const panel = (): React.JSX.Element => (
  <div className="flex h-[980px] flex-col bg-sidebar">
    <BotMeetingsPanel />
  </div>
)

export const overview = defineFixture({ width: 340, setup, render: panel })

export const notes = defineFixture({
  width: 340,
  setup,
  render: panel,
  interact: async (frame) => {
    const deadline = Date.now() + 3000
    let row: HTMLElement | null = null
    while (!row && Date.now() < deadline) {
      row =
        [...frame.querySelectorAll('button')].find((button) =>
          button.textContent?.includes('Q1 roadmap planning')
        ) ?? null
      if (!row) {
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
    }
    row?.click()
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
})
