// Shapes shared by the worker, the panel and the tests. Everything here is plain JSON so it can
// live in the plugin's storage and cross the panel <-> worker bridge unchanged.
import type { Visual } from './visual'

export type Level = 'beginner' | 'intermediate' | 'advanced'

/** How much support a lesson gives, picked from how well the learner knows its concepts. */
export type LessonMode = 'worked' | 'faded'

export type ProviderId = 'claude-cli' | 'anthropic-api' | 'custom-command' | 'offline'

/** One piece of real code an agent wrote, as the mentor saw it. */
export type Snippet = {
  id: string
  workspaceId: string | null
  /** Path as the agent reported it (usually absolute). */
  file: string
  language: string
  /** The code after the change. */
  code: string
  /** The code it replaced, when the agent reported it. */
  before?: string
  agent: string | null
  capturedAt: number
  source: 'tool' | 'git'
}

export type LessonStep = { label: string; detail: string }

export type LessonQa = { question: string; answer: string; askedAt: number }

export type LessonStatus = 'new' | 'understood' | 'confusing' | 'dismissed'

export type Lesson = {
  id: string
  createdAt: number
  snippet: Snippet
  title: string
  /** Concept ids, catalog ids first. */
  concepts: string[]
  mode: LessonMode
  /** PRIMM "Predict": asked before the explanation is shown. */
  predict?: { question: string; answer: string }
  whatItDoes: string
  whyThisWay: string
  /** Subgoal labels: the code broken into named steps. */
  steps: LessonStep[]
  pitfalls: string[]
  /** PRIMM "Modify": a small change the learner can try on their own. */
  tryIt?: string
  alternatives?: string
  /** A trace, flowchart or compare, only when a picture explains the code better than words. */
  visual?: Visual
  generatedBy: 'ai' | 'offline'
  status: LessonStatus
  qa: LessonQa[]
}

export type CardKind = 'recall' | 'predict' | 'explain' | 'spot-bug' | 'parsons'

export type Card = {
  id: string
  lessonId: string
  conceptId: string | null
  kind: CardKind
  prompt: string
  answer: string
  code?: string
  language?: string
  /** When the card is next due, in ms since the epoch. */
  due: number
  /** Current interval in days (0 while relearning). */
  interval: number
  ease: number
  reps: number
  lapses: number
  lastReviewed?: number
}

export type Grade = 'again' | 'hard' | 'good' | 'easy'

export type ConceptStat = {
  id: string
  /** A concept the AI named that is not in the built-in catalog. */
  custom?: { name: string; summary: string; category: string }
  seen: number
  reviews: number
  correct: number
  confusing: number
  firstSeen: number
  lastSeen: number
}

export type MentorState = {
  version: 1
  lessons: Lesson[]
  cards: Card[]
  concepts: Record<string, ConceptStat>
  /** Lessons, reviews and AI requests per local day, keyed `YYYY-MM-DD`, newest few kept. */
  days: Record<string, DayStats>
  /** A timed pause ends here; null when not paused or paused until turned back on. */
  pausedUntil: number | null
  /** Paused until the learner turns Mentor back on. */
  pausedIndefinitely: boolean
  /** One tutor conversation per concept id. */
  tutor: Record<string, TutorThread>
  lastError: { message: string; at: number } | null
}

export type DayStats = {
  lessons: number
  reviews: number
  /** AI requests made this day: lessons, follow-ups, tutor messages and quizzes. */
  ai?: number
}

/** The quick actions on a concept page, plus `ask` for typed questions and quiz answers. */
export type TutorAction = 'simple' | 'example' | 'when-not' | 'compare' | 'visual' | 'quiz' | 'ask'

export type TutorMessage = {
  id: string
  role: 'learner' | 'tutor'
  text: string
  at: number
  action?: TutorAction
  /** A recall card the tutor proposed for this answer. */
  card?: { front: string; back: string }
  visual?: Visual
  /** Set once the learner saved this answer as a review card. */
  savedCardId?: string
}

export type TutorQuiz = {
  /** The question being answered, 1 to 3. */
  step: number
  /** Wrong answers to the current question: one earns a hint, two reveal the answer. */
  attempts: number
  correct: number
}

export type TutorThread = { messages: TutorMessage[]; quiz?: TutorQuiz }

export type MentorSettings = {
  enabled: boolean
  level: Level
  provider: ProviderId
  model: string
  customCommand: string
  lessonsPerTurn: number
  dailyLessonCap: number
  /** AI requests per local day across lessons and the tutor; the offline library never counts. */
  dailyAiUses: number
  learningGoals: string
  notify: boolean
  gitFallback: boolean
  skipPaths: string
}

export const DEFAULT_SETTINGS: MentorSettings = {
  enabled: true,
  level: 'intermediate',
  provider: 'claude-cli',
  model: '',
  customCommand: '',
  lessonsPerTurn: 1,
  dailyLessonCap: 8,
  dailyAiUses: 20,
  learningGoals: '',
  notify: false,
  gitFallback: true,
  skipPaths: ''
}
