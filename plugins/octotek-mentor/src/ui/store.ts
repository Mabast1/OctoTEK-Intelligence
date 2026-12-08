// Panel view state and the requests that fill it.
import { atom, plugin, read, set } from 'orca'
import type { Card as ReviewCard, Lesson, TutorAction } from '../core/types'
import type { ConceptRow } from '../core/state'
import type { Stage } from '../core/mastery'
import type { PauseMode } from '../core/limits'
import type { ConceptPage, MentorView, ReviewView } from '../protocol'

export type TabId = 'lessons' | 'review' | 'concepts' | 'progress'

export const view = atom<MentorView | null>(null)
export const review = atom<ReviewView | null>(null)
export const concepts = atom<ConceptRow[] | null>(null)
export const tab = atom<TabId>('tab', 'lessons', { persist: 'plugin' })
export const revealed = atom<Record<string, boolean>>({})
export const answerShown = atom(false)
export const questions = atom<Record<string, string>>({})
export const asking = atom<string | null>(null)
export const selectedConcept = atom<string | null>('concept', null, { persist: 'plugin' })
export const notice = atom<string | null>(null)
/** Why a lesson's last follow-up got no answer, by lesson id. */
export const askErrors = atom<Record<string, string>>({})
export const apiKeyDraft = atom('')
export const loadError = atom<string | null>(null)
export const pauseMenuOpen = atom(false)
export const conceptPage = atom<ConceptPage | null>(null)
export const tutorDraft = atom('')
export const tutorBusy = atom<TutorAction | null>(null)
export const tutorError = atom<string | null>(null)
/** A lesson opened from a concept page; the Lessons tab shows it alone until closed. */
export const focusedLesson = atom<Lesson | null>(null)

export const STAGE_TONE: Record<Stage, 'accent' | 'warning' | 'neutral' | 'success'> = {
  new: 'accent',
  learning: 'warning',
  familiar: 'neutral',
  mastered: 'success'
}
export const STAGE_LABEL: Record<Stage, string> = {
  new: 'New',
  learning: 'Learning',
  familiar: 'Familiar',
  mastered: 'Mastered'
}
export const KIND_LABEL: Record<ReviewCard['kind'], string> = {
  recall: 'Recall',
  predict: 'Predict',
  explain: 'Explain it',
  'spot-bug': 'Spot the bug',
  parsons: 'Put the lines in order'
}
export const PROVIDER_LABEL: Record<MentorView['provider'], string> = {
  'claude-cli': 'Claude Code CLI',
  'anthropic-api': 'Anthropic API key',
  'custom-command': 'Custom command',
  offline: 'Built-in library (offline)'
}

export function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export async function refresh(): Promise<void> {
  try {
    const [nextView, nextReview] = await Promise.all([
      plugin.request('mentor.view', { limit: 25 }),
      plugin.request('mentor.review')
    ])
    set(view, nextView)
    set(review, nextReview)
    set(loadError, null)
    if (read(tab) === 'concepts') {
      await loadConcepts()
      const open = read(selectedConcept)
      if (open && !read(tutorBusy)) {
        set(conceptPage, await plugin.request('mentor.conceptPage', { conceptId: open }))
      }
    }
  } catch (error) {
    set(loadError, message(error))
  }
}

export async function loadConcepts(): Promise<void> {
  const { rows } = await plugin.request('mentor.concepts')
  set(concepts, rows)
}

export async function run(action: () => Promise<string | void>): Promise<void> {
  try {
    const text = await action()
    if (text) {
      set(notice, text)
    }
  } catch (error) {
    set(notice, message(error))
  }
}

export function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path
}

export function selectTab(next: string): void {
  set(tab, next as TabId)
  if (next === 'concepts') {
    void loadConcepts()
  }
  if (next === 'review') {
    set(answerShown, false)
  }
}

const PAUSE_NOTICE: Record<PauseMode, string> = {
  hour: 'Paused for an hour. No AI requests until then; reviews and past lessons still work.',
  tomorrow:
    'Paused until midnight. No AI requests until then; reviews and past lessons still work.',
  indefinite:
    'Paused until you turn it back on. No AI requests and agent turns are not read; reviews and past lessons still work.',
  resume: 'Mentor is on again.'
}

export async function pauseMentor(mode: PauseMode): Promise<void> {
  set(pauseMenuOpen, false)
  await run(async () => {
    await plugin.request('mentor.pause', { mode })
    await refresh()
    return PAUSE_NOTICE[mode]
  })
}

export async function openConcept(conceptId: string | null): Promise<void> {
  set(selectedConcept, conceptId)
  set(conceptPage, null)
  set(tutorError, null)
  set(tutorDraft, '')
  if (conceptId) {
    await run(async () => {
      set(conceptPage, await plugin.request('mentor.conceptPage', { conceptId }))
    })
  }
}

export function openLesson(lesson: Lesson): void {
  set(focusedLesson, lesson)
  set(revealed, { ...read(revealed), [lesson.id]: true })
  selectTab('lessons')
}

async function reloadPage(conceptId: string): Promise<void> {
  set(conceptPage, await plugin.request('mentor.conceptPage', { conceptId }))
}

export async function sendTutor(action: TutorAction, text = ''): Promise<void> {
  const conceptId = read(selectedConcept)
  if (!conceptId || read(tutorBusy)) {
    return
  }
  set(tutorBusy, action)
  set(tutorError, null)
  try {
    const result = await plugin.request(
      'mentor.tutor',
      { conceptId, action, text },
      { timeoutMs: 120_000 }
    )
    if (result.error) {
      set(tutorError, result.error)
    } else {
      set(tutorDraft, '')
    }
    await reloadPage(conceptId)
  } catch (error) {
    set(tutorError, message(error))
  } finally {
    set(tutorBusy, null)
  }
}

export async function tutorCall(call: (conceptId: string) => Promise<unknown>): Promise<void> {
  const conceptId = read(selectedConcept)
  if (!conceptId) {
    return
  }
  await run(async () => {
    await call(conceptId)
    await reloadPage(conceptId)
  })
}
