// The concept tutor's state: one conversation per concept, a three-question quiz, and turning an
// answer into a review card. Pure functions over MentorState; the worker does the AI call.
import { newCardFields } from './srs'
import type { Card, MentorState, TutorAction, TutorMessage, TutorQuiz, TutorThread } from './types'
import { parseVisual, type Visual } from './visual'

/** Messages kept per concept; older ones are dropped. */
export const MAX_THREAD_MESSAGES = 50
/** Messages the tutor is shown from the conversation so far. */
export const PROMPT_HISTORY = 10
export const QUIZ_LENGTH = 3
/** Lessons and tutor cards share the card store; tutor cards name their concept here. */
export const TUTOR_LESSON_PREFIX = 'tutor:'

export type QuizGrade = 'correct' | 'partial' | 'incorrect'

/** What the learner's side of the conversation shows for a quick action. */

export const ACTION_LABEL: Record<TutorAction, string> = {
  simple: 'Explain it simply',
  example: 'Show another example',
  'when-not': 'When should I not use it?',
  compare: 'Compare it with…',
  visual: 'Show me visually',
  quiz: 'Quiz me',
  ask: 'Question'
}

function isMessage(value: unknown): value is TutorMessage {
  const m = value as TutorMessage
  return (
    typeof m === 'object' &&
    m !== null &&
    typeof m.id === 'string' &&
    (m.role === 'learner' || m.role === 'tutor') &&
    typeof m.text === 'string' &&
    typeof m.at === 'number'
  )
}

export function normalizeTutor(raw: unknown): Record<string, TutorThread> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {}
  }
  const threads: Record<string, TutorThread> = {}
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const thread = value as Partial<TutorThread> | null
    const messages = Array.isArray(thread?.messages) ? thread.messages.filter(isMessage) : []
    const quiz = thread?.quiz
    const validQuiz =
      quiz && typeof quiz.step === 'number' && quiz.step >= 1 && quiz.step <= QUIZ_LENGTH
        ? quiz
        : undefined
    threads[id] = {
      messages: messages.slice(-MAX_THREAD_MESSAGES),
      ...(validQuiz ? { quiz: validQuiz } : {})
    }
  }
  return threads
}

export function threadOf(state: MentorState, conceptId: string): TutorThread {
  return state.tutor[conceptId] ?? { messages: [] }
}

/** Adds messages to a concept's conversation, keeping the newest MAX_THREAD_MESSAGES. */
export function appendMessages(
  state: MentorState,
  conceptId: string,
  messages: readonly TutorMessage[],
  quiz: TutorQuiz | undefined | 'keep' = 'keep'
): MentorState {
  const current = threadOf(state, conceptId)
  const nextQuiz = quiz === 'keep' ? current.quiz : quiz
  const thread: TutorThread = {
    messages: [...current.messages, ...messages].slice(-MAX_THREAD_MESSAGES),
    ...(nextQuiz ? { quiz: nextQuiz } : {})
  }
  return { ...state, tutor: { ...state.tutor, [conceptId]: thread } }
}

/** The part of the conversation a prompt includes: the last PROMPT_HISTORY messages. */
export function promptHistory(thread: TutorThread): TutorMessage[] {
  return thread.messages.slice(-PROMPT_HISTORY)
}

export function stopQuiz(state: MentorState, conceptId: string): MentorState {
  const current = threadOf(state, conceptId)
  if (!current.quiz) {
    return state
  }
  return { ...state, tutor: { ...state.tutor, [conceptId]: { messages: current.messages } } }
}

/**
 * The quiz after the tutor graded an answer. Right (or partly right) moves on; a first wrong
 * answer earns a hint on the same question; a second reveals it and moves on. Undefined ends it.
 */
export function advanceQuiz(quiz: TutorQuiz, grade: QuizGrade | null): TutorQuiz | undefined {
  if (grade === 'incorrect' && quiz.attempts === 0) {
    return { ...quiz, attempts: 1 }
  }
  const correct = quiz.correct + (grade === 'correct' ? 1 : 0)
  return quiz.step >= QUIZ_LENGTH ? undefined : { step: quiz.step + 1, attempts: 0, correct }
}

export type TutorReply = {
  text: string
  card?: { front: string; back: string }
  visual?: Visual
  grade: QuizGrade | null
}

const GRADES: readonly QuizGrade[] = ['correct', 'partial', 'incorrect']

/** Splits a tutor reply into its Markdown answer and the optional JSON block that ends it. */
export function parseTutorReply(raw: string): TutorReply {
  const fence = /```json\s*([\s\S]*?)```\s*$/i.exec(raw.trimEnd())
  const text = (fence ? raw.slice(0, fence.index) : raw).trim()
  let meta: Record<string, unknown> = {}
  if (fence) {
    try {
      const parsed = JSON.parse(fence[1]!) as unknown
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        meta = parsed as Record<string, unknown>
      }
    } catch {
      // A broken block only loses the extras; the answer itself still shows.
    }
  }
  const card = meta.card as { front?: unknown; back?: unknown } | undefined
  const front = typeof card?.front === 'string' ? card.front.trim().slice(0, 400) : ''
  const back = typeof card?.back === 'string' ? card.back.trim().slice(0, 1200) : ''
  const grade = GRADES.includes(meta.grade as QuizGrade) ? (meta.grade as QuizGrade) : null
  const visual = parseVisual(meta.visual)
  return {
    text: text.slice(0, 6000),
    grade,
    ...(front && back ? { card: { front, back } } : {}),
    ...(visual ? { visual } : {})
  }
}

/**
 * Saves a tutor answer as a recall card on its concept: the tutor's proposed front and back when
 * it gave one, else the learner's question before it and the answer. Saving twice is a no-op.
 */
export function saveTutorCard(
  state: MentorState,
  conceptId: string,
  messageId: string,
  now: number,
  cardId: string
): { state: MentorState; card: Card | null } {
  const thread = threadOf(state, conceptId)
  const index = thread.messages.findIndex((m) => m.id === messageId && m.role === 'tutor')
  const message = thread.messages[index]
  if (!message || message.savedCardId) {
    return { state, card: null }
  }
  let asked: TutorMessage | undefined
  for (let i = index - 1; i >= 0 && !asked; i--) {
    asked = thread.messages[i]!.role === 'learner' ? thread.messages[i] : undefined
  }
  const front = message.card?.front ?? asked?.text ?? 'Explain this idea in your own words.'
  const back = message.card?.back ?? message.text
  const card: Card = {
    id: cardId,
    lessonId: `${TUTOR_LESSON_PREFIX}${conceptId}`,
    conceptId,
    kind: 'recall',
    prompt: front.slice(0, 600),
    answer: back.slice(0, 2000),
    ...newCardFields(now)
  }
  const messages = thread.messages.map((m) =>
    m.id === messageId ? { ...m, savedCardId: cardId } : m
  )
  return {
    state: {
      ...state,
      cards: [...state.cards, card],
      tutor: { ...state.tutor, [conceptId]: { ...thread, messages } }
    },
    card
  }
}
