import { conceptById } from './concepts'
import type { NewConcept } from './lesson-build'
import { masteryOf, stageOf, type Stage } from './mastery'
import { dueCards, isCorrect, nextDue, schedule } from './srs'
import { normalizeTutor } from './tutor'
import type { Card, ConceptStat, Grade, Lesson, LessonStatus, Level, MentorState } from './types'

export const MAX_LESSONS = 200
export const MAX_CARDS = 600
const MAX_DAYS = 60

export function emptyState(): MentorState {
  return {
    version: 1,
    lessons: [],
    cards: [],
    concepts: {},
    days: {},
    pausedUntil: null,
    pausedIndefinitely: false,
    tutor: {},
    lastError: null
  }
}

/** Reads whatever storage holds into a valid state; unknown or broken data starts fresh. */
export function normalizeState(raw: unknown): MentorState {
  if (typeof raw !== 'object' || raw === null || (raw as { version?: unknown }).version !== 1) {
    return emptyState()
  }
  const value = raw as Partial<MentorState>
  return {
    version: 1,
    lessons: Array.isArray(value.lessons)
      ? value.lessons.filter((l) => l && typeof l.id === 'string')
      : [],
    cards: Array.isArray(value.cards)
      ? value.cards.filter((c) => c && typeof c.id === 'string' && typeof c.due === 'number')
      : [],
    concepts: typeof value.concepts === 'object' && value.concepts !== null ? value.concepts : {},
    days: typeof value.days === 'object' && value.days !== null ? value.days : {},
    pausedUntil: typeof value.pausedUntil === 'number' ? value.pausedUntil : null,
    pausedIndefinitely: value.pausedIndefinitely === true,
    tutor: normalizeTutor(value.tutor),
    lastError: value.lastError ?? null
  }
}

export function dayKey(now: number): string {
  const d = new Date(now)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function bumpDay(
  days: MentorState['days'],
  now: number,
  field: 'lessons' | 'reviews' | 'ai'
): MentorState['days'] {
  const key = dayKey(now)
  const current = days[key] ?? { lessons: 0, reviews: 0 }
  const next = { ...days, [key]: { ...current, [field]: (current[field] ?? 0) + 1 } }
  const keys = Object.keys(next).sort()
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX_DAYS))) {
    delete next[old]
  }
  return next
}

function touchConcept(
  concepts: Record<string, ConceptStat>,
  id: string,
  now: number,
  change: Partial<Pick<ConceptStat, 'seen' | 'reviews' | 'correct' | 'confusing'>>,
  custom?: ConceptStat['custom']
): Record<string, ConceptStat> {
  const current: ConceptStat = concepts[id] ?? {
    id,
    seen: 0,
    reviews: 0,
    correct: 0,
    confusing: 0,
    firstSeen: now,
    lastSeen: now
  }
  return {
    ...concepts,
    [id]: {
      ...current,
      ...(custom && !current.custom ? { custom } : {}),
      seen: current.seen + (change.seen ?? 0),
      reviews: current.reviews + (change.reviews ?? 0),
      correct: current.correct + (change.correct ?? 0),
      confusing: current.confusing + (change.confusing ?? 0),
      lastSeen: now
    }
  }
}

export function lessonsToday(state: MentorState, now: number): number {
  return state.days[dayKey(now)]?.lessons ?? 0
}

export function addLesson(
  state: MentorState,
  lesson: Lesson,
  cards: Card[],
  newConcepts: NewConcept[],
  now: number
): MentorState {
  let concepts = state.concepts
  for (const id of lesson.concepts) {
    const fresh = newConcepts.find((c) => c.id === id)
    concepts = touchConcept(
      concepts,
      id,
      now,
      { seen: 1 },
      fresh ? { name: fresh.name, summary: fresh.summary, category: 'Other' } : undefined
    )
  }
  const lessons = [lesson, ...state.lessons].slice(0, MAX_LESSONS)
  let allCards = [...state.cards, ...cards]
  if (allCards.length > MAX_CARDS) {
    // Drop the cards the learner knows best first: they need the reviews least.
    allCards = [...allCards].sort((a, b) => a.interval - b.interval).slice(0, MAX_CARDS)
  }
  return {
    ...state,
    lessons,
    cards: allCards,
    concepts,
    days: bumpDay(state.days, now, 'lessons'),
    lastError: null
  }
}

export function setLessonStatus(
  state: MentorState,
  lessonId: string,
  status: LessonStatus,
  now: number
): MentorState {
  const lesson = state.lessons.find((l) => l.id === lessonId)
  if (!lesson || lesson.status === status) {
    return state
  }
  let concepts = state.concepts
  let cards = state.cards
  if (status === 'confusing') {
    for (const id of lesson.concepts) {
      concepts = touchConcept(concepts, id, now, { confusing: 1 })
    }
    // Confusing material comes back soon instead of days later.
    cards = cards.map((card) =>
      card.lessonId === lessonId ? { ...card, due: Math.min(card.due, now) } : card
    )
  }
  if (status === 'dismissed') {
    cards = cards.filter((card) => card.lessonId !== lessonId)
  }
  const lessons = state.lessons.map((l) => (l.id === lessonId ? { ...l, status } : l))
  return { ...state, lessons, cards, concepts }
}

export function addQa(
  state: MentorState,
  lessonId: string,
  question: string,
  answer: string,
  now: number
): MentorState {
  return {
    ...state,
    lessons: state.lessons.map((l) =>
      l.id === lessonId ? { ...l, qa: [...l.qa, { question, answer, askedAt: now }].slice(-10) } : l
    )
  }
}

export function reviewCard(
  state: MentorState,
  cardId: string,
  grade: Grade,
  now: number
): MentorState {
  const card = state.cards.find((c) => c.id === cardId)
  if (!card) {
    return state
  }
  const next = schedule(card, grade, now)
  const concepts = card.conceptId
    ? touchConcept(state.concepts, card.conceptId, now, {
        reviews: 1,
        correct: isCorrect(grade) ? 1 : 0
      })
    : state.concepts
  return {
    ...state,
    cards: state.cards.map((c) => (c.id === cardId ? next : c)),
    concepts,
    days: bumpDay(state.days, now, 'reviews')
  }
}

/** Consecutive days, ending today or yesterday, with at least one lesson or review. */
export function streak(state: MentorState, now: number): number {
  const active = (key: string) => {
    const day = state.days[key]
    return !!day && day.lessons + day.reviews > 0
  }
  const DAY = 24 * 60 * 60 * 1000
  let cursor = now
  if (!active(dayKey(cursor))) {
    cursor -= DAY
  }
  let count = 0
  while (active(dayKey(cursor))) {
    count++
    cursor -= DAY
  }
  return count
}

export type ConceptRow = {
  id: string
  name: string
  category: string
  summary: string
  why?: string
  pitfall?: string
  mastery: number
  stage: Stage
  seen: number
  reviews: number
  lastSeen: number
  lessonIds: string[]
}

export function conceptRows(state: MentorState, level: Level): ConceptRow[] {
  return Object.values(state.concepts)
    .map((stat) => {
      const known = conceptById(stat.id)
      return {
        id: stat.id,
        name: known?.name ?? stat.custom?.name ?? stat.id,
        category: known?.category ?? stat.custom?.category ?? 'Other',
        summary: known?.summary ?? stat.custom?.summary ?? '',
        why: known?.why,
        pitfall: known?.pitfall,
        mastery: masteryOf(stat),
        stage: stageOf(stat, level),
        seen: stat.seen,
        reviews: stat.reviews,
        lastSeen: stat.lastSeen,
        lessonIds: state.lessons.filter((l) => l.concepts.includes(stat.id)).map((l) => l.id)
      }
    })
    .sort((a, b) => b.lastSeen - a.lastSeen)
}

export type Summary = {
  newLessons: number
  dueCards: number
  nextDueAt: number | null
  lessonsToday: number
  reviewsToday: number
  totalLessons: number
  streak: number
  stages: Record<Stage, number>
}

export function summarize(state: MentorState, level: Level, now: number): Summary {
  const stages: Record<Stage, number> = { new: 0, learning: 0, familiar: 0, mastered: 0 }
  for (const stat of Object.values(state.concepts)) {
    stages[stageOf(stat, level)]++
  }
  const today = state.days[dayKey(now)] ?? { lessons: 0, reviews: 0 }
  return {
    newLessons: state.lessons.filter((l) => l.status === 'new').length,
    dueCards: dueCards(state.cards, now).length,
    nextDueAt: nextDue(state.cards, now),
    lessonsToday: today.lessons,
    reviewsToday: today.reviews,
    totalLessons: state.lessons.length,
    streak: streak(state, now),
    stages
  }
}
