// Shapes shared by the worker, the panel and the tests. Everything here is plain JSON so it can
// live in the plugin's storage and cross the panel <-> worker bridge unchanged.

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
  /** Lessons made per local day, keyed `YYYY-MM-DD`, newest few kept. */
  days: Record<string, { lessons: number; reviews: number }>
  pausedUntil: number | null
  lastError: { message: string; at: number } | null
}

export type MentorSettings = {
  enabled: boolean
  level: Level
  provider: ProviderId
  model: string
  customCommand: string
  lessonsPerTurn: number
  dailyLessonCap: number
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
  learningGoals: '',
  notify: false,
  gitFallback: true,
  skipPaths: ''
}
