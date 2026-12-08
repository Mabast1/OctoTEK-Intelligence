import { assert, test } from 'orca/testing'
import { newCardFields, schedule } from './srs'
import type { Card } from './types'

const DAY = 24 * 60 * 60 * 1000

function card(): Card {
  return {
    id: 'c',
    lessonId: 'l',
    conceptId: null,
    kind: 'recall',
    prompt: 'p',
    answer: 'a',
    ...newCardFields(0)
  }
}

test('each successful review waits longer than the last, and a lapse starts over soon', () => {
  let c = card()
  let now = 0
  const gaps: number[] = []
  for (let i = 0; i < 6; i++) {
    c = schedule(c, 'good', now)
    gaps.push(c.due - now)
    now = c.due
  }
  for (let i = 1; i < gaps.length; i++) {
    assert.ok(gaps[i]! > gaps[i - 1]!, `gap ${i} should grow: ${gaps.join(', ')}`)
  }
  assert.equal(gaps[0], DAY)

  const lapsed = schedule(c, 'again', now)
  assert.equal(lapsed.reps, 0)
  assert.equal(lapsed.lapses, 1)
  assert.ok(lapsed.due - now <= 15 * 60 * 1000)
  assert.ok(lapsed.ease < c.ease)
})

test('ease never falls below its floor and intervals stay capped', () => {
  let c = card()
  for (let i = 0; i < 20; i++) {
    c = schedule(c, 'again', i)
  }
  assert.equal(c.ease, 1.3)
  c = { ...card(), reps: 10, interval: 170, ease: 3 }
  assert.equal(schedule(c, 'easy', 0).interval, 180)
})
