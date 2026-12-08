import { assert, test } from 'orca/testing'
import {
  addLesson,
  dayKey,
  emptyState,
  MAX_LESSONS,
  normalizeState,
  setLessonStatus,
  streak
} from './state'
import { newCardFields } from './srs'
import type { Card, Lesson } from './types'

function lesson(id: string, concepts: string[] = ['closures']): Lesson {
  return {
    id,
    createdAt: 0,
    snippet: {
      id: `s${id}`,
      workspaceId: null,
      file: 'a.ts',
      language: 'typescript',
      code: 'x',
      agent: null,
      capturedAt: 0,
      source: 'tool'
    },
    title: id,
    concepts,
    mode: 'worked',
    whatItDoes: 'w',
    whyThisWay: 'y',
    steps: [],
    pitfalls: [],
    generatedBy: 'offline',
    status: 'new',
    qa: []
  }
}

function card(id: string, lessonId: string, due: number): Card {
  return {
    id,
    lessonId,
    conceptId: 'closures',
    kind: 'recall',
    prompt: 'p',
    answer: 'a',
    ...newCardFields(0),
    due
  }
}

test('stored data that is missing, old or corrupted loads as a fresh state instead of crashing', () => {
  assert.deepEqual(normalizeState(null), emptyState())
  assert.deepEqual(normalizeState({ version: 2, lessons: [1] }), emptyState())
  const loaded = normalizeState({
    version: 1,
    lessons: [null, lesson('a')],
    cards: [{ id: 'x' }],
    concepts: 'bad',
    days: null
  })
  assert.deepEqual(
    loaded.lessons.map((l) => l.id),
    ['a']
  )
  assert.deepEqual(loaded.cards, [])
  assert.deepEqual(loaded.concepts, {})
})

test('lessons are capped, newest first, and each one counts its concepts as seen', () => {
  let state = emptyState()
  for (let i = 0; i < MAX_LESSONS + 5; i++) {
    state = addLesson(state, lesson(`l${i}`), [], [], 1000 + i)
  }
  assert.equal(state.lessons.length, MAX_LESSONS)
  assert.equal(state.lessons[0]?.id, `l${MAX_LESSONS + 4}`)
  assert.equal(state.concepts.closures?.seen, MAX_LESSONS + 5)
})

test('confusing brings a lesson’s cards back now; dismissing removes them', () => {
  let state = addLesson(
    emptyState(),
    lesson('a'),
    [card('c1', 'a', 10_000), card('c2', 'a', 20_000)],
    [],
    0
  )
  state = addLesson(state, lesson('b'), [card('c3', 'b', 30_000)], [], 0)
  const confused = setLessonStatus(state, 'a', 'confusing', 500)
  assert.deepEqual(
    confused.cards.map((c) => c.due),
    [500, 500, 30_000]
  )
  assert.equal(confused.concepts.closures?.confusing, 1)
  const dismissed = setLessonStatus(state, 'a', 'dismissed', 500)
  assert.deepEqual(
    dismissed.cards.map((c) => c.id),
    ['c3']
  )
})

test('a streak counts consecutive active days ending today or yesterday', () => {
  const DAY = 24 * 60 * 60 * 1000
  const now = new Date(2026, 11, 8, 12).getTime()
  const days = (offsets: number[]) =>
    Object.fromEntries(offsets.map((o) => [dayKey(now - o * DAY), { lessons: 1, reviews: 0 }]))
  assert.equal(streak({ ...emptyState(), days: days([0, 1, 2, 4]) }, now), 3)
  assert.equal(streak({ ...emptyState(), days: days([1, 2]) }, now), 2)
  assert.equal(streak({ ...emptyState(), days: days([2, 3]) }, now), 0)
})
