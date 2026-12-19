// A colleague's demo plans, the plan running on its Stage in a call, and a short record of what it
// showed there, which the owner reads after the call.
import {
  describePlans,
  describeRunningPlan,
  MAX_PLANS,
  parsePlan,
  planScenes,
  type DemoPlan
} from './demo-plans'
import type { Kv } from './kv'
import type { StageScene } from './stage-scenes'

export type StageLogEntry = { at: number; text: string }

const MAX_LOG = 200
const plansKey = (botId: string) => `demo-plans:${botId}`
const runningKey = (meetingId: string, botId: string) => `demo-running:${meetingId}:${botId}`
const logKey = (meetingId: string, botId: string) => `stage-log:${meetingId}:${botId}`

export class DemoDesk {
  constructor(
    private readonly store: Kv,
    private readonly now: () => number
  ) {}

  async plans(botId: string): Promise<DemoPlan[]> {
    return (await this.store.get<DemoPlan[]>(plansKey(botId))) ?? []
  }

  async save(botId: string, id: string, raw: unknown): Promise<DemoPlan | string> {
    const plan = parsePlan(id, raw, this.now())
    if (typeof plan === 'string') {
      return plan
    }
    const plans = (await this.plans(botId)).filter((entry) => entry.id !== id)
    if (plans.length >= MAX_PLANS) {
      return 'too_many_plans'
    }
    await this.store.put(plansKey(botId), [...plans, plan])
    return plan
  }

  async remove(botId: string, id: string): Promise<boolean> {
    const plans = await this.plans(botId)
    const left = plans.filter((entry) => entry.id !== id)
    await this.store.put(plansKey(botId), left)
    return left.length !== plans.length
  }

  /** The demos it may offer, for its answers; null when it has none. */
  async offer(botId: string): Promise<string | null> {
    const plans = await this.plans(botId)
    return plans.length ? describePlans(plans) : null
  }

  /** Starts a plan: what to put on the Stage, or a string saying why not. */
  async start(meetingId: string, botId: string, id: string): Promise<StageScene[] | string> {
    const plan = (await this.plans(botId)).find((entry) => entry.id === id)
    if (!plan) {
      return `There is no demo called ${id}.`
    }
    await this.store.put(runningKey(meetingId, botId), plan.id)
    await this.log(meetingId, botId, `Started the demo "${plan.title}"`)
    return planScenes(plan)
  }

  async running(meetingId: string, botId: string): Promise<string | null> {
    const id = await this.store.get<string>(runningKey(meetingId, botId))
    const plan = id ? (await this.plans(botId)).find((entry) => entry.id === id) : undefined
    return plan ? describeRunningPlan(plan) : null
  }

  async finish(meetingId: string, botId: string): Promise<void> {
    await this.store.delete(runningKey(meetingId, botId))
  }

  async log(meetingId: string, botId: string, text: string): Promise<void> {
    const entries = (await this.store.get<StageLogEntry[]>(logKey(meetingId, botId))) ?? []
    const last = entries[entries.length - 1]
    if (last?.text === text) {
      return
    }
    entries.push({ at: this.now(), text: text.slice(0, 300) })
    await this.store.put(logKey(meetingId, botId), entries.slice(-MAX_LOG))
  }

  async history(meetingId: string, botId: string): Promise<StageLogEntry[]> {
    return (await this.store.get<StageLogEntry[]>(logKey(meetingId, botId))) ?? []
  }

  async forget(meetingId: string, botId: string): Promise<void> {
    await this.store.delete(logKey(meetingId, botId))
    await this.store.delete(runningKey(meetingId, botId))
  }
}
