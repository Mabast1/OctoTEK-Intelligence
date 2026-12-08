// Concept pages and the concept tutor. Every AI request here is one the learner asked for; the
// generator refuses it while Mentor is paused or over today's AI budget.
import type { OrcaWorkerApi } from 'orca/worker'
import { conceptVisual } from '../core/concept-visuals'
import { aiBlockedReason } from '../core/limits'
import { conceptRows } from '../core/state'
import {
  ACTION_LABEL,
  advanceQuiz,
  appendMessages,
  parseTutorReply,
  promptHistory,
  saveTutorCard,
  stopQuiz,
  threadOf
} from '../core/tutor'
import { buildTutorPrompt } from '../core/tutor-prompt'
import type { MentorSettings, MentorState, TutorAction, TutorQuiz } from '../core/types'
import type { ConceptPage, TutorResult } from '../protocol'
import type { Mentor } from './handlers'
import { newId } from './settings'

const ACTIONS: readonly TutorAction[] = [
  'simple',
  'example',
  'when-not',
  'compare',
  'visual',
  'quiz',
  'ask'
]
const NO_PROVIDER =
  'The tutor needs an AI provider. Pick one under Settings → Plugins → OctoTEK Mentor → Who writes the lessons.'

function tutorBlocked(state: MentorState, config: MentorSettings, now: number): string | null {
  return (
    aiBlockedReason(state, config.dailyAiUses, now) ??
    (config.provider === 'offline' ? NO_PROVIDER : null)
  )
}

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path
}

function conceptLessons(state: MentorState, conceptId: string) {
  return state.lessons.filter((l) => l.status !== 'dismissed' && l.concepts.includes(conceptId))
}

async function conceptPage(mentor: Mentor, conceptId: string): Promise<ConceptPage | null> {
  const state = await mentor.load()
  const config = await mentor.settings()
  const row = conceptRows(state, config.level).find((r) => r.id === conceptId)
  if (!row) {
    return null
  }
  const now = Date.now()
  const cards = state.cards.filter((c) => c.conceptId === conceptId)
  const nextReviewAt = cards.reduce<number | null>(
    (next, card) => (next === null || card.due < next ? card.due : next),
    null
  )
  const visual = conceptVisual(conceptId)
  return {
    row,
    ...(visual ? { visual } : {}),
    lessons: conceptLessons(state, conceptId).slice(0, 5),
    nextReviewAt,
    cardCount: cards.length,
    thread: threadOf(state, conceptId),
    tutorBlocked: tutorBlocked(state, config, now)
  }
}

async function askTutor(
  mentor: Mentor,
  input: { conceptId: string; action: TutorAction; text?: string },
  signal: AbortSignal | undefined
): Promise<TutorResult> {
  const { conceptId, action } = input
  const text = (input.text ?? '').trim().slice(0, 1500)
  const state = await mentor.load()
  const config = await mentor.settings()
  const thread = threadOf(state, conceptId)
  const row = conceptRows(state, config.level).find((r) => r.id === conceptId)
  if (!row || !ACTIONS.includes(action) || (action === 'ask' && !text)) {
    return { thread, error: 'Type a question first.' }
  }
  const blocked = tutorBlocked(state, config, Date.now())
  const generate = mentor.generator(config)
  if (blocked || !generate) {
    return { thread, error: blocked ?? NO_PROVIDER }
  }
  // A typed message during a quiz is the answer; any other action ends the quiz.
  const answering = action === 'ask' ? thread.quiz : undefined
  const prompt = buildTutorPrompt({
    concept: row,
    level: config.level,
    snippets: conceptLessons(state, conceptId)
      .slice(0, 2)
      .map((l) => ({
        file: fileName(l.snippet.file),
        language: l.snippet.language,
        code: l.snippet.code
      })),
    history: promptHistory(thread),
    action,
    text,
    ...(answering ? { quiz: answering } : {})
  })
  let raw: string
  try {
    raw = await generate(prompt, { signal, timeoutMs: 110_000 })
  } catch (error) {
    return { thread, error: error instanceof Error ? error.message : String(error) }
  }
  const reply = parseTutorReply(raw)
  if (!reply.text) {
    return { thread, error: 'The tutor sent an empty answer. Try again.' }
  }
  let quiz: TutorQuiz | undefined
  if (action === 'quiz') {
    quiz = { step: 1, attempts: 0, correct: 0 }
  } else if (answering) {
    quiz = advanceQuiz(answering, reply.grade)
  }
  const now = Date.now()
  const learnerText =
    action === 'ask' ? text : text ? `${ACTION_LABEL[action]} ${text}` : ACTION_LABEL[action]
  const next = await mentor.commit((s) =>
    appendMessages(
      s,
      conceptId,
      [
        { id: newId('m'), role: 'learner', text: learnerText, at: now, action },
        {
          id: newId('m'),
          role: 'tutor',
          text: reply.text,
          at: now,
          action,
          ...(reply.card ? { card: reply.card } : {}),
          ...(reply.visual ? { visual: reply.visual } : {})
        }
      ],
      quiz
    )
  )
  return { thread: threadOf(next, conceptId) }
}

export function registerTutorHandlers(orca: OrcaWorkerApi, mentor: Mentor): void {
  const { panels } = orca
  panels.handle('mentor.conceptPage', async ({ conceptId }) => conceptPage(mentor, conceptId))
  panels.handle('mentor.tutor', async (input, { signal }) => askTutor(mentor, input, signal))
  panels.handle('mentor.tutorStopQuiz', async ({ conceptId }) => {
    const next = await mentor.commit((s) => stopQuiz(s, conceptId))
    return { thread: threadOf(next, conceptId) }
  })
  panels.handle('mentor.saveTutorCard', async ({ conceptId, messageId }) => {
    let saved = false
    const next = await mentor.commit((s) => {
      const result = saveTutorCard(s, conceptId, messageId, Date.now(), newId('c'))
      saved = result.card !== null
      return result.state
    })
    return { thread: threadOf(next, conceptId), saved }
  })
}
