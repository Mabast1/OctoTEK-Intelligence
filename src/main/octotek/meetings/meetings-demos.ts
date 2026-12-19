// Pintella™ demos: the owner's browsers connected for demos, the demos each colleague is ready to
// give, and the Stage it shares in a call (or in a rehearsal before one).
import { shell } from 'electron'
import type { MeetingsActionResult } from '../../../shared/octotek/meetings'
import {
  inputToPlanBody,
  type ConnectedBrowser,
  type DemoPlan,
  type DemoPlanInput,
  type RehearsalTurn,
  type StageAction,
  type StageView
} from '../../../shared/octotek/meeting-demos'
import { meetingsServiceUrl } from './meetings-client'
import { failure, meetings } from './meetings-session'

async function attempt<T>(work: () => Promise<T>): Promise<MeetingsActionResult<T>> {
  try {
    return { ok: true, value: await work() }
  } catch (error) {
    return failure(error)
  }
}

const part = encodeURIComponent

export const connectedBrowsers = () =>
  attempt(
    async () =>
      (await meetings().call<{ browsers: ConnectedBrowser[] }>('GET', '/v1/meetings/browsers'))
        .browsers
  )

/** Opens the connect page in the default browser, where the Pintella™ demo extension picks it up. */
export const connectBrowser = () =>
  attempt(async () => {
    const answer = await meetings().call<{ url: string }>('POST', '/v1/meetings/browsers')
    await openServicePage(answer.url)
    return true as const
  })

export const removeBrowser = (device: string) =>
  attempt(async () => {
    await meetings().call('DELETE', `/v1/meetings/browsers/${part(device)}`)
    return true as const
  })

export const demoPlans = (botId: string) =>
  attempt(() => meetings().call<DemoPlan[]>('GET', `/v1/meetings/colleagues/${part(botId)}/demos`))

export const saveDemoPlan = (botId: string, id: string, input: DemoPlanInput) =>
  attempt(() =>
    meetings().call<DemoPlan>(
      'PUT',
      `/v1/meetings/colleagues/${part(botId)}/demos/${part(id)}`,
      inputToPlanBody(input)
    )
  )

export const removeDemoPlan = (botId: string, id: string) =>
  attempt(async () => {
    await meetings().call('DELETE', `/v1/meetings/colleagues/${part(botId)}/demos/${part(id)}`)
    return true as const
  })

const stagePath = (meetingId: string, botId: string) =>
  `/v1/meetings/${part(meetingId)}/stage/${part(botId)}`

export const stageView = (meetingId: string, botId: string) =>
  attempt(() => meetings().call<StageView>('GET', stagePath(meetingId, botId)))

export const stageControl = (meetingId: string, botId: string, action: StageAction) =>
  attempt(() =>
    meetings().call<StageView>('POST', `${stagePath(meetingId, botId)}/control`, action)
  )

export const startDemo = (meetingId: string, botId: string, id: string) =>
  attempt(() => meetings().call<StageView>('POST', `${stagePath(meetingId, botId)}/demo`, { id }))

export const rehearse = (meetingId: string, botId: string, question: string, fresh: boolean) =>
  attempt(() =>
    meetings().call<{ text: string; turns: RehearsalTurn[] }>(
      'POST',
      `${stagePath(meetingId, botId)}/rehearse`,
      { question, fresh }
    )
  )

/** Only pages of the meetings service open from here, never an address the renderer made up. */
export async function openServicePage(url: string): Promise<boolean> {
  const base = new URL(meetingsServiceUrl())
  let target: URL
  try {
    target = new URL(url)
  } catch {
    return false
  }
  if (target.origin !== base.origin || !/^\/(stage|connect)\b/.test(target.pathname)) {
    return false
  }
  await shell.openExternal(target.toString())
  return true
}
