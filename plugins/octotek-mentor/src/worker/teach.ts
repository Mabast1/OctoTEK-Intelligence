// Turns one picked change into a lesson and its review cards.
import { offlineDraft, materializeCards, parseLessonDraft, parsonsCard } from '../core/lesson-build'
import type { LessonDraft, NewConcept } from '../core/lesson-build'
import { buildLessonPrompt } from '../core/lesson-prompt'
import { modeFor, stageOf } from '../core/mastery'
import { SAMPLE_DRAFT, SAMPLE_SNIPPET } from '../core/sample'
import { windowCode, type Candidate } from '../core/select'
import type { Card, Lesson, MentorSettings, MentorState, Snippet } from '../core/types'
import type { Generate } from './ai'
import { newId } from './settings'

export type Job = {
  candidate: Candidate
  workspaceId: string | null
  agent: string | null
  task?: string
}

export type Written = {
  lesson: Lesson
  cards: Card[]
  newConcepts: NewConcept[]
  /** Why the AI lesson failed, when the offline one was used instead. */
  error: string | null
}

async function draftWithAi(generate: Generate, prompt: string): Promise<LessonDraft> {
  const reply = await generate(prompt)
  try {
    return parseLessonDraft(reply)
  } catch {
    const again = `${prompt}\n\nYour previous reply was not valid JSON in the requested shape. Reply with only the JSON object.`
    return parseLessonDraft(await generate(again))
  }
}

function snippetFor(job: Job, now: number): { snippet: Snippet; offset: number } {
  const { change, detections, language } = job.candidate
  const window = windowCode(change.code, detections[0]?.firstLine ?? 1)
  const before = change.before && change.before.length < 6000 ? change.before : undefined
  return {
    offset: window.offset,
    snippet: {
      id: newId('s'),
      workspaceId: job.workspaceId,
      file: change.file,
      language,
      code: window.code,
      before,
      agent: job.agent,
      capturedAt: now,
      source: 'tool'
    }
  }
}

export async function writeLesson(
  job: Job,
  context: { state: MentorState; config: MentorSettings; generate: Generate | null; now: number }
): Promise<Written> {
  const { state, config, generate, now } = context
  const { snippet, offset } = snippetFor(job, now)
  const detections = job.candidate.detections.map((d) => ({
    ...d,
    firstLine: Math.max(1, d.firstLine - offset)
  }))
  const detected = detections
    .slice(0, 6)
    .map((d) => ({ id: d.id, stage: stageOf(state.concepts[d.id], config.level) }))
  const mode = modeFor(
    detected.map((d) => d.stage),
    config.level
  )
  const mastered = Object.values(state.concepts)
    .filter((stat) => stageOf(stat, config.level) === 'mastered')
    .map((stat) => stat.id)
    .slice(0, 30)

  let draft = offlineDraft(snippet, detections, mode)
  let generatedBy: Lesson['generatedBy'] = 'offline'
  let error: string | null = null
  if (generate) {
    const prompt = buildLessonPrompt({
      snippet,
      level: config.level,
      mode,
      detected,
      mastered,
      goals: config.learningGoals,
      task: job.task
    })
    try {
      draft = await draftWithAi(generate, prompt)
      generatedBy = 'ai'
    } catch (reason) {
      error = reason instanceof Error ? reason.message : String(reason)
    }
  }

  const concepts = [...draft.lesson.concepts]
  for (const d of detections.slice(0, 3)) {
    if (!concepts.includes(d.id) && concepts.length < 5) {
      concepts.push(d.id)
    }
  }
  const lesson: Lesson = {
    ...draft.lesson,
    concepts,
    id: newId('l'),
    createdAt: now,
    snippet,
    mode,
    generatedBy,
    status: 'new',
    qa: []
  }
  const parsons = parsonsCard(snippet, concepts[0] ?? null, now)
  const drafts = parsons ? [...draft.cards, parsons] : draft.cards
  const cards = materializeCards(drafts, lesson, snippet, now, () => newId('c'))
  return { lesson, cards, newConcepts: draft.newConcepts, error }
}

/** The hand-written sample lesson; its cards are due at once so Review has something to try. */
export function sampleLesson(now: number): { lesson: Lesson; cards: Card[] } {
  const snippet: Snippet = { ...SAMPLE_SNIPPET, id: newId('s'), capturedAt: now }
  const lesson: Lesson = {
    ...SAMPLE_DRAFT.lesson,
    id: newId('l'),
    createdAt: now,
    snippet,
    mode: 'worked',
    generatedBy: 'ai',
    status: 'new',
    qa: []
  }
  const parsons = parsonsCard(snippet, 'async-await', now)
  const drafts = parsons ? [...SAMPLE_DRAFT.cards, parsons] : SAMPLE_DRAFT.cards
  const cards = materializeCards(drafts, lesson, snippet, now, () => newId('c'))
  return { lesson, cards: cards.map((card) => ({ ...card, due: now })) }
}
