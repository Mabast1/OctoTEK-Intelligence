import { defineFixture } from '../../component-fixtures/component-fixture'
import { publishBots } from '@/lib/bot-catalog-snapshot'
import { makeFolderWorkspace } from '@/store/folder-workspaces/folder-workspace.test-fixture'
import type { Bot } from '../../../../shared/bot-types'
import { ConfirmationDialogProvider } from '../dismiss/confirmation/confirmation-dialog'
import { BotRow } from './BotRow'

function bot(id: string, name: string, avatar: string, fields: Partial<Bot> = {}): Bot {
  return {
    id,
    name,
    hostId: 'local',
    folder: id,
    folderWorkspaceId: `fw-${id}`,
    agent: 'claude',
    avatar: `mascot:${avatar}`,
    paused: false,
    notifications: { needsPermission: true, taskComplete: true, couldNotFinish: true },
    members: [],
    slack: null,
    linear: null,
    github: null,
    chatSessionId: `chat-${id}`,
    createdAt: 1,
    updatedAt: 1,
    ...fields
  }
}

const SOULS: Record<string, string> = {
  crm: 'Plans how OctoCRM grows: positioning, pricing and the roadmap for the next quarter.',
  enroll: 'Builds and fixes the OctoEnroll app: reviews pull requests, fixes bugs and deploys.',
  desk: 'Resets passwords, sets up laptops and VPN access for new staff.',
  leads: 'Finds new leads, writes outreach and keeps the CRM pipeline clean.',
  inbox: 'Keeps my calendar and inbox in order and sends meeting reminders.',
  blog: 'Writes blog posts and social content in our brand voice.'
}

const BOTS = [
  bot('crm', 'OctoCRM Strategist', 'A1'),
  bot('enroll', 'OctoEnroll Engineer', 'B1'),
  bot('desk', 'IT Help Desk', 'G1'),
  bot('leads', 'Nova', 'D1'),
  bot('inbox', 'Mochi', 'Q1'),
  bot('blog', 'Echo', 'T1', { role: 'Content Lead' })
]

function stubSoulFiles(): void {
  const fs = window.api.fs
  const soul = (path: string) => SOULS[path.split('/').at(-2) ?? '']
  Reflect.set(window.api, 'fs', {
    ...fs,
    readFile: (args: Parameters<typeof fs.readFile>[0]) =>
      soul(args.filePath)
        ? Promise.resolve({ content: `# Bot\n\n${soul(args.filePath)}\n`, isBinary: false })
        : fs.readFile(args)
  })
}

export const sidebar = defineFixture({
  width: 300,
  setup: () => {
    publishBots(BOTS, { threadReplies: false, webhooks: undefined, waits: {} })
    stubSoulFiles()
  },
  render: () => (
    <ConfirmationDialogProvider>
      <div className="bg-background p-3">
        <div className="flex flex-col rounded-lg border border-border bg-worktree-sidebar py-1 pr-1.5 text-worktree-sidebar-foreground">
          {BOTS.map((owner) => (
            <BotRow
              key={owner.id}
              bot={owner}
              home={makeFolderWorkspace({
                id: owner.folderWorkspaceId,
                name: owner.name,
                folderPath: `/bots/${owner.folder}`
              })}
              isActive={owner.id === 'leads'}
              onOpen={() => {}}
            />
          ))}
        </div>
      </div>
    </ConfirmationDialogProvider>
  )
})
