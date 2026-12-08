// Panel view state and the requests that fill it.
import { atom, plugin, read, set } from 'orca'
import type { Card as ReviewCard } from '../core/types'
import type { ConceptRow } from '../core/state'
import type { Stage } from '../core/mastery'
import type { MentorView, ReviewView } from '../protocol'

export type TabId = 'lessons' | 'review' | 'concepts' | 'progress'

export const view = atom<MentorView | null>(null)
export const review = atom<ReviewView | null>(null)
export const concepts = atom<ConceptRow[] | null>(null)
export const tab = atom<TabId>('tab', 'lessons', { persist: 'plugin' })
export const revealed = atom<Record<string, boolean>>({})
export const answerShown = atom(false)
export const questions = atom<Record<string, string>>({})
export const asking = atom<string | null>(null)
export const selectedConcept = atom<string | null>(null)
export const notice = atom<string | null>(null)
export const apiKeyDraft = atom('')
export const loadError = atom<string | null>(null)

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
