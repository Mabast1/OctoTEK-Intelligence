// The panel <-> worker contract, declared once: src/panel.tsx and src/worker.ts both read it.
import type { Card, Grade, Lesson, LessonStatus, Level, ProviderId } from './core/types'
import type { ConceptRow, Summary } from './core/state'
import type { Stage } from './core/mastery'

export type MentorView = {
  lessons: Lesson[]
  totalLessons: number
  summary: Summary
  level: Level
  provider: ProviderId
  enabled: boolean
  pausedUntil: number | null
  busy: number
  lastError: { message: string; at: number } | null
  hasApiKey: boolean
  /** Name and learner stage of every concept the listed lessons use. */
  concepts: Record<string, { name: string; stage: Stage }>
  dailyLessonCap: number
}

export type ReviewView = { due: Card[]; nextDueAt: number | null; reviewedToday: number }

declare module 'orca' {
  // Declaration merging needs interfaces here.
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface PluginRequests {
    'mentor.view': { input: { limit?: number }; output: MentorView }
    'mentor.review': { output: ReviewView }
    'mentor.grade': { input: { cardId: string; grade: Grade }; output: ReviewView }
    'mentor.setStatus': {
      input: { lessonId: string; status: LessonStatus }
      output: { ok: boolean }
    }
    'mentor.ask': { input: { lessonId: string; question: string }; output: { answer: string } }
    'mentor.openFile': { input: { lessonId: string }; output: { opened: boolean; reason?: string } }
    'mentor.concepts': { output: { rows: ConceptRow[] } }
    'mentor.explainLatest': { output: { message: string } }
    'mentor.pause': { input: { minutes: number | null }; output: { pausedUntil: number | null } }
    'mentor.setApiKey': { input: { key: string | null }; output: { hasApiKey: boolean } }
    'mentor.sample': { output: { message: string } }
  }
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface PluginPanelEvents {
    /** Posted whenever lessons, reviews or the queue change; the panel re-reads what it shows. */
    'mentor.changed': { busy: number; newLessons: number; dueCards: number }
  }
}
