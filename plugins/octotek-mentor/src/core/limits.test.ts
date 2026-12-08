import { assert, test } from 'orca/testing'
import {
  aiBlockedReason,
  aiUsesToday,
  applyPause,
  countAiUse,
  isPaused,
  nextLocalMidnight,
  pauseInfo
} from './limits'
import { emptyState, normalizeState } from './state'

const NOON = new Date(2026, 11, 8, 12, 0, 0).getTime()
const HOUR = 60 * 60 * 1000

test('each pause choice sets when Mentor comes back, and resume clears it', () => {
  const hour = applyPause(emptyState(), 'hour', NOON)
  assert.equal(hour.pausedUntil, NOON + HOUR)
  assert.ok(isPaused(hour, NOON + HOUR - 1))
  assert.ok(!isPaused(hour, NOON + HOUR))

  const tomorrow = applyPause(emptyState(), 'tomorrow', NOON)
  assert.equal(tomorrow.pausedUntil, new Date(2026, 11, 9, 0, 0, 0).getTime())
  assert.ok(isPaused(tomorrow, tomorrow.pausedUntil! - 1))
  assert.ok(!isPaused(tomorrow, tomorrow.pausedUntil!))

  const resumed = applyPause(tomorrow, 'resume', NOON)
  assert.ok(!isPaused(resumed, NOON))
  assert.equal(pauseInfo(resumed, NOON), null)
})

test('an indefinite pause never runs out and survives a reload from storage', () => {
  const paused = applyPause(emptyState(), 'indefinite', NOON)
  const reloaded = normalizeState(JSON.parse(JSON.stringify(paused)))
  const yearLater = NOON + 365 * 24 * HOUR
  assert.ok(isPaused(reloaded, yearLater))
  assert.deepEqual(pauseInfo(reloaded, yearLater), { until: null, indefinite: true })
  // A later timed choice replaces it rather than stacking on it.
  assert.ok(!applyPause(reloaded, 'hour', NOON).pausedIndefinitely)
})

test('"until tomorrow" is local midnight, also just before it', () => {
  const late = new Date(2026, 11, 8, 23, 59, 30).getTime()
  assert.equal(nextLocalMidnight(late), new Date(2026, 11, 9).getTime())
  assert.equal(
    nextLocalMidnight(new Date(2026, 11, 31, 8).getTime()),
    new Date(2027, 0, 1).getTime()
  )
})

test('AI uses count per local day and start again from zero the next day', () => {
  let state = emptyState()
  state = countAiUse(countAiUse(state, NOON), NOON + HOUR)
  assert.equal(aiUsesToday(state, NOON), 2)
  const justBeforeMidnight = new Date(2026, 11, 8, 23, 59, 59).getTime()
  const justAfterMidnight = new Date(2026, 11, 9, 0, 0, 1).getTime()
  assert.equal(aiUsesToday(state, justBeforeMidnight), 2)
  assert.equal(aiUsesToday(state, justAfterMidnight), 0)
  // Counting AI uses leaves the lesson and review tallies alone.
  const today = Object.values(state.days)[0]!
  assert.equal(today.lessons, 0)
  assert.equal(today.reviews, 0)
})

test('AI requests are refused while paused and once the daily budget is spent', () => {
  let state = emptyState()
  assert.equal(aiBlockedReason(state, 2, NOON), null)
  state = countAiUse(countAiUse(state, NOON), NOON)
  assert.match(aiBlockedReason(state, 2, NOON)!, /today's 2 AI requests/)
  assert.equal(aiBlockedReason(state, 2, NOON + 24 * HOUR), null)
  assert.match(aiBlockedReason(emptyState(), 0, NOON)!, /today's 0 AI requests/)
  const paused = applyPause(emptyState(), 'indefinite', NOON)
  assert.match(aiBlockedReason(paused, 20, NOON)!, /paused/)
})
