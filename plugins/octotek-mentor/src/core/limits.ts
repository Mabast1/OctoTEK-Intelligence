// The two switches that keep Mentor from spending AI credit: a pause and a daily AI budget.
import { bumpDay, dayKey } from './state'
import type { MentorState } from './types'

export type PauseMode = 'hour' | 'tomorrow' | 'indefinite' | 'resume'

/** What the panel and status bar show: null while Mentor runs. */
export type PauseInfo = { until: number | null; indefinite: boolean } | null

const HOUR = 60 * 60 * 1000

/** The next local midnight after `now`. */
export function nextLocalMidnight(now: number): number {
  const d = new Date(now)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
}

/** The state after the learner picks a pause choice (or resumes). */
export function applyPause(state: MentorState, mode: PauseMode, now: number): MentorState {
  switch (mode) {
    case 'hour':
      return { ...state, pausedUntil: now + HOUR, pausedIndefinitely: false }
    case 'tomorrow':
      return { ...state, pausedUntil: nextLocalMidnight(now), pausedIndefinitely: false }
    case 'indefinite':
      return { ...state, pausedUntil: null, pausedIndefinitely: true }
    case 'resume':
      return { ...state, pausedUntil: null, pausedIndefinitely: false }
  }
}

export function pauseInfo(state: MentorState, now: number): PauseInfo {
  if (state.pausedIndefinitely) {
    return { until: null, indefinite: true }
  }
  return state.pausedUntil !== null && state.pausedUntil > now
    ? { until: state.pausedUntil, indefinite: false }
    : null
}

export function isPaused(state: MentorState, now: number): boolean {
  return pauseInfo(state, now) !== null
}

export function aiUsesToday(state: MentorState, now: number): number {
  return state.days[dayKey(now)]?.ai ?? 0
}

export function aiBudgetLeft(state: MentorState, limit: number, now: number): number {
  return Math.max(0, limit - aiUsesToday(state, now))
}

export function countAiUse(state: MentorState, now: number): MentorState {
  return { ...state, days: bumpDay(state.days, now, 'ai') }
}

/** Why no AI request may run now, or null when one may. */
export function aiBlockedReason(state: MentorState, limit: number, now: number): string | null {
  if (isPaused(state, now)) {
    return 'Mentor is paused, so it makes no AI requests. Resume it to use the tutor or get AI lessons.'
  }
  if (aiBudgetLeft(state, limit, now) <= 0) {
    return `You have used today's ${limit} AI request${limit === 1 ? '' : 's'}. The tutor is back tomorrow; lessons use the built-in library until then. You can raise "AI uses per day" in Settings → Plugins → OctoTEK Mentor.`
  }
  return null
}
