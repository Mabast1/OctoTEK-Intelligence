import { assert, test } from 'orca/testing'
import { emptyState, normalizeState } from './state'
import {
  advanceQuiz,
  appendMessages,
  MAX_THREAD_MESSAGES,
  parseTutorReply,
  PROMPT_HISTORY,
  promptHistory,
  saveTutorCard,
  stopQuiz,
  threadOf
} from './tutor'
import { buildTutorPrompt } from './tutor-prompt'
import type { TutorMessage } from './types'

function message(
  i: number,
  role: TutorMessage['role'] = i % 2 ? 'tutor' : 'learner'
): TutorMessage {
  return { id: `m${i}`, role, text: `message ${i}`, at: i }
}

test('a concept conversation keeps its newest 50 messages and prompts see the last 10', () => {
  let state = emptyState()
  for (let i = 0; i < 70; i++) {
    state = appendMessages(state, 'closures', [message(i)])
  }
  const thread = threadOf(state, 'closures')
  assert.equal(thread.messages.length, MAX_THREAD_MESSAGES)
  assert.equal(thread.messages[0]!.id, 'm20')
  const history = promptHistory(thread)
  assert.equal(history.length, PROMPT_HISTORY)
  assert.equal(history.at(-1)!.id, 'm69')
  // Other concepts are untouched, and the thread survives storage.
  assert.equal(threadOf(state, 'recursion').messages.length, 0)
  const reloaded = normalizeState(JSON.parse(JSON.stringify(state)))
  assert.equal(threadOf(reloaded, 'closures').messages.length, MAX_THREAD_MESSAGES)
})

test('stored threads with broken messages or a bad quiz load cleanly', () => {
  const state = normalizeState({
    ...emptyState(),
    tutor: {
      closures: {
        messages: [message(1), { id: 3 }, null],
        quiz: { step: 9, attempts: 0, correct: 0 }
      },
      broken: 'nope'
    }
  })
  assert.equal(threadOf(state, 'closures').messages.length, 1)
  assert.equal(threadOf(state, 'closures').quiz, undefined)
  assert.equal(threadOf(state, 'broken').messages.length, 0)
})

test('the quiz moves on when right, hints once when wrong, then reveals and moves on', () => {
  const start = { step: 1, attempts: 0, correct: 0 }
  assert.deepEqual(advanceQuiz(start, 'correct'), { step: 2, attempts: 0, correct: 1 })
  const hinted = advanceQuiz(start, 'incorrect')
  assert.deepEqual(hinted, { step: 1, attempts: 1, correct: 0 })
  assert.deepEqual(advanceQuiz(hinted!, 'incorrect'), { step: 2, attempts: 0, correct: 0 })
  assert.equal(advanceQuiz({ step: 3, attempts: 0, correct: 2 }, 'partial'), undefined)
  let state = appendMessages(emptyState(), 'closures', [message(0)], start)
  assert.ok(threadOf(state, 'closures').quiz)
  state = stopQuiz(state, 'closures')
  assert.equal(threadOf(state, 'closures').quiz, undefined)
  assert.equal(threadOf(state, 'closures').messages.length, 1)
})

test('a tutor reply splits into the answer and its hidden JSON extras', () => {
  const reply = parseTutorReply(
    'A closure keeps its variables.\n\n```json\n{"grade":"partial","card":{"front":"What does a closure keep?","back":"Its outer variables."},"visual":{"kind":"none"}}\n```'
  )
  assert.equal(reply.text, 'A closure keeps its variables.')
  assert.equal(reply.grade, 'partial')
  assert.deepEqual(reply.card, { front: 'What does a closure keep?', back: 'Its outer variables.' })
  assert.equal(reply.visual, undefined)
  const broken = parseTutorReply('Still an answer.\n```json\n{not json\n```')
  assert.equal(broken.text, 'Still an answer.')
  assert.equal(broken.grade, null)
  assert.equal(parseTutorReply('Plain answer, no block.').text, 'Plain answer, no block.')
})

test('Save as card makes one recall card from the tutor card, or from the question and answer', () => {
  let state = appendMessages(emptyState(), 'closures', [
    { id: 'q', role: 'learner', text: 'Why use a closure here?', at: 1 },
    { id: 'a', role: 'tutor', text: 'It keeps the counter private.', at: 2 },
    { id: 'b', role: 'tutor', text: 'More', at: 3, card: { front: 'F', back: 'B' } }
  ])
  const first = saveTutorCard(state, 'closures', 'a', 10, 'c1')
  assert.equal(first.card!.prompt, 'Why use a closure here?')
  assert.equal(first.card!.answer, 'It keeps the counter private.')
  assert.equal(first.card!.conceptId, 'closures')
  assert.equal(first.card!.due, 10)
  state = first.state
  assert.equal(threadOf(state, 'closures').messages[1]!.savedCardId, 'c1')
  // Saving the same answer again adds nothing.
  const again = saveTutorCard(state, 'closures', 'a', 11, 'c2')
  assert.equal(again.card, null)
  assert.equal(again.state.cards.length, 1)
  const proposed = saveTutorCard(state, 'closures', 'b', 12, 'c3')
  assert.equal(proposed.card!.prompt, 'F')
  assert.equal(proposed.card!.answer, 'B')
  // A learner message cannot be saved as a card.
  assert.equal(saveTutorCard(state, 'closures', 'q', 13, 'c4').card, null)
})

test('the tutor prompt is grounded, trimmed, and Socratic for quiz answers', () => {
  const history = Array.from({ length: 12 }, (_, i) => message(i))
  const prompt = buildTutorPrompt({
    concept: { name: 'Closures', summary: 'A function that remembers.', pitfall: 'Stale values.' },
    level: 'beginner',
    snippets: [{ file: 'a.ts', language: 'typescript', code: 'const f = () => x' }],
    history: history.slice(-PROMPT_HISTORY),
    action: 'ask',
    text: 'my answer',
    quiz: { step: 2, attempts: 0, correct: 1 }
  })
  assert.match(prompt, /Closures/)
  assert.match(prompt, /const f = \(\) => x/)
  assert.match(prompt, /quiz question 2 of 3/)
  assert.match(prompt, /ONE hint/)
  assert.ok(!prompt.includes('message 0\n') && !prompt.includes('message 1\n'))
  const quizStart = buildTutorPrompt({
    concept: { name: 'Closures', summary: 's' },
    level: 'advanced',
    snippets: [],
    history: [],
    action: 'quiz',
    text: ''
  })
  assert.match(quizStart, /predict the output/)
})
