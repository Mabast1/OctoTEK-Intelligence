// The panel <-> worker contract, declared once: src/panel.tsx and src/worker.ts both read it.
import type {
  Card,
  Grade,
  Lesson,
  LessonStatus,
  Level,
  ProviderId,
  TutorAction,
  TutorThread
} from './core/types'
import type { ConceptRow, Summary } from './core/state'
import type { Stage } from './core/mastery'
import type { PauseInfo, PauseMode } from './core/limits'
import type { Visual } from './core/visual'

export type MentorView = {
  lessons: Lesson[]
  totalLessons: number
  summary: Summary
  level: Level
  provider: ProviderId
  enabled: boolean
  paused: PauseInfo
  /** AI requests made today, and the daily budget from Settings. */
  aiUsesToday: number
  dailyAiUses: number
  busy: number
  lastError: { message: string; at: number } | null
  hasApiKey: boolean
  /** Name and learner stage of every concept the listed lessons use. */
  concepts: Record<string, { name: string; stage: Stage }>
  dailyLessonCap: number
}

export type ReviewView = { due: Card[]; nextDueAt: number | null; reviewedToday: number }

/** Everything a concept page shows. */
export type ConceptPage = {
  row: ConceptRow
  /** A hand-written picture of the concept from the library, when there is one. */
  visual?: Visual
  /** The newest lessons that use it, newest first. */
  lessons: Lesson[]
  nextReviewAt: number | null
  cardCount: number
  thread: TutorThread
  /** Why the tutor cannot answer now (paused, daily limit, offline), or null. */
  tutorBlocked: string | null
}

export type TutorResult = { thread: TutorThread; error?: string }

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
    'mentor.ask': {
      input: { lessonId: string; question: string }
      // `saved` is false when no answer was made; `answer` then says why.
      output: { answer: string; saved: boolean }
    }
    'mentor.openFile': { input: { lessonId: string }; output: { opened: boolean; reason?: string } }
    'mentor.concepts': { output: { rows: ConceptRow[] } }
    'mentor.explainLatest': { output: { message: string } }
    'mentor.pause': { input: { mode: PauseMode }; output: { paused: PauseInfo } }
    'mentor.conceptPage': { input: { conceptId: string }; output: ConceptPage | null }
    'mentor.tutor': {
      input: { conceptId: string; action: TutorAction; text?: string }
      output: TutorResult
    }
    'mentor.tutorStopQuiz': { input: { conceptId: string }; output: TutorResult }
    'mentor.saveTutorCard': {
      input: { conceptId: string; messageId: string }
      output: TutorResult & { saved: boolean }
    }
    'mentor.setApiKey': { input: { key: string | null }; output: { hasApiKey: boolean } }
    'mentor.sample': { output: { message: string } }
  }
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface PluginPanelEvents {
    /** Posted whenever lessons, reviews or the queue change; the panel re-reads what it shows. */
    'mentor.changed': { busy: number; newLessons: number; dueCards: number }
  }
}
