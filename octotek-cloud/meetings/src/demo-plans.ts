// Demos a colleague is ready to give: its owner writes them once (where to start, which sites it may
// visit, slides to open with, and the path to walk), rehearses them, and the colleague starts one in
// a call when someone asks to see it. Plans are per colleague and never leave the owner's account.
import { allowedHosts, demoUrl } from './browser-link'
import { parseScenes, type StageScene } from './stage-scenes'

export type DemoPlan = {
  id: string
  title: string
  /** When to give it, in the owner's words: "when someone asks how reporting works". */
  summary: string
  /** The page the browser tab starts at; none for a demo drawn only on the Stage. */
  url?: string
  /** Other sites the tab may go to (sign-in, docs). */
  allow?: string[]
  /** Scenes drawn on the Stage before the browser, like a title slide. */
  scenes: StageScene[]
  /** The path to walk and what to say on the way, in the owner's words. */
  talkingPoints: string
  updatedAt: number
}

export const MAX_PLANS = 20
const PLAN_ID = /^[a-z0-9][a-z0-9-]{0,39}$/

export function isPlanId(value: string): boolean {
  return PLAN_ID.test(value)
}

function line(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** A plan from the desktop, checked; a string says what is wrong. */
export function parsePlan(id: string, raw: unknown, now: number): DemoPlan | string {
  if (!isPlanId(id)) {
    return 'invalid_id'
  }
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const title = line(input.title, 80)
  if (!title) {
    return 'title_required'
  }
  const url = input.url === undefined || input.url === '' ? null : demoUrl(input.url)
  if (input.url && !url) {
    return 'invalid_url'
  }
  const scenes = parseScenes(input.scenes)
    .filter((scene) => scene.kind !== 'browser')
    .slice(0, 12)
  const allow =
    url && Array.isArray(input.allow)
      ? allowedHosts(
          url,
          input.allow.filter((host): host is string => typeof host === 'string')
        ).slice(1)
      : []
  const talkingPoints =
    typeof input.talkingPoints === 'string'
      ? input.talkingPoints.replace(/\r\n?/g, '\n').trim().slice(0, 4000)
      : ''
  if (!url && scenes.length === 0) {
    return 'nothing_to_show'
  }
  return {
    id,
    title,
    summary: line(input.summary, 300),
    ...(url ? { url } : {}),
    ...(allow.length ? { allow } : {}),
    scenes,
    talkingPoints,
    updatedAt: now
  }
}

/** What goes on the Stage when the plan starts: its scenes, then the browser tab. */
export function planScenes(plan: DemoPlan): StageScene[] {
  return [
    ...plan.scenes,
    ...(plan.url
      ? [
          {
            kind: 'browser' as const,
            title: plan.title,
            url: plan.url,
            ...(plan.allow ? { allow: plan.allow } : {})
          }
        ]
      : [])
  ]
}

/** The demos a colleague can offer, as it is told before it answers. */
export function describePlans(plans: readonly DemoPlan[]): string {
  return plans
    .map((plan) => `- ${plan.id}: ${plan.title}${plan.summary ? ` (${plan.summary})` : ''}`)
    .join('\n')
}

/** The plan running on a Stage, for every answer while it runs. */
export function describeRunningPlan(plan: DemoPlan): string {
  return [
    `You are giving the demo "${plan.title}".`,
    plan.talkingPoints
      ? `The path your owner wants you to walk, and what to say on the way:\n${plan.talkingPoints}`
      : 'Walk through it in a sensible order and keep each step short.',
    'Go one step at a time, check people are following, and answer questions as they come, then pick up where you left off.'
  ].join('\n')
}
