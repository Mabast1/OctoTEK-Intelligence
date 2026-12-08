import { assert, test } from 'orca/testing'
import { extractJsonObject, parseLessonDraft, parsonsCard } from './lesson-build'
import type { Snippet } from './types'

test('finds the JSON object in a reply with fences, prose and braces inside strings', () => {
  const reply =
    'Here you go:\n```json\n{"title": "Use {braces} and \\"quotes\\"", "n": {"deep": [1, 2]}}\n```\nDone {not json}'
  assert.deepEqual(extractJsonObject(reply), {
    title: 'Use {braces} and "quotes"',
    n: { deep: [1, 2] }
  })
  assert.throws(() => extractJsonObject('no json here'))
  assert.throws(() => extractJsonObject('{"open": true'))
})

test('keeps what is usable from a lesson reply and refuses one without an explanation', () => {
  const draft = parseLessonDraft(
    JSON.stringify({
      title: 'Guarding against null',
      concepts: [
        { id: 'optional-chaining', name: 'x' },
        { id: 'Brand New Idea', name: 'Brand new idea', summary: 'S' },
        'try-catch'
      ],
      predict: { question: 'Q?', answer: '' },
      whatItDoes: 'Does a thing.',
      whyThisWay: 'Because.',
      steps: [
        { label: 'Check input', lines: '1-2', detail: 'It checks.' },
        { label: '', detail: 'dropped' }
      ],
      pitfalls: ['p1', 42],
      cards: [
        { kind: 'weird', concept: 'try-catch', prompt: 'P', answer: 'A' },
        { kind: 'predict', concept: 'unknown', prompt: 'P2', answer: 'A2' },
        { kind: 'recall', prompt: 'no answer' }
      ]
    })
  )
  assert.deepEqual(draft.lesson.concepts, ['optional-chaining', 'brand-new-idea', 'try-catch'])
  assert.deepEqual(draft.newConcepts, [
    { id: 'brand-new-idea', name: 'Brand new idea', summary: 'S' }
  ])
  assert.equal(draft.lesson.predict, undefined)
  assert.deepEqual(draft.lesson.steps, [{ label: 'Check input (lines 1-2)', detail: 'It checks.' }])
  assert.deepEqual(draft.lesson.pitfalls, ['p1'])
  assert.deepEqual(
    draft.cards.map((c) => [c.kind, c.conceptId]),
    [
      ['recall', 'try-catch'],
      ['predict', 'optional-chaining']
    ]
  )
  assert.throws(() => parseLessonDraft('{"title": "No body"}'))
})

test('the answer to a Parsons card puts the shuffled lines back in their real order', () => {
  const code = [
    'function sum(xs) {',
    '  let total = 0',
    '  for (const x of xs) {',
    '    total += x',
    '  }',
    '  return total',
    '}'
  ].join('\n')
  const snippet: Snippet = {
    id: 's',
    workspaceId: null,
    file: 'a.js',
    language: 'javascript',
    code,
    agent: null,
    capturedAt: 0,
    source: 'tool'
  }
  for (const seed of [1, 2, 3, 99, 12345]) {
    const card = parsonsCard(snippet, null, seed)!
    const shown = new Map(card.code!.split('\n').map((line) => [line.slice(0, 1), line.slice(3)]))
    const order = /\*\*([A-F ]+)\*\*/.exec(card.answer)![1]!.split(' ')
    const rebuilt = order.map((letter) => shown.get(letter))
    const original = code
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    const start = original.indexOf(rebuilt[0]!)
    assert.deepEqual(rebuilt, original.slice(start, start + rebuilt.length))
    assert.notDeepEqual([...shown.values()], rebuilt)
  }
})
