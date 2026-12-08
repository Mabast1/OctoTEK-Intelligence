import { assert, test } from 'orca/testing'
import { conceptVisual, SAMPLE_TRACE } from './concept-visuals'
import { parseLessonDraft } from './lesson-build'
import { layoutFlow, MAX_FLOW_NODES, MAX_TRACE_ROWS, parseVisual } from './visual'

const FLOW = {
  kind: 'flow',
  nodes: [
    { id: 'a', label: 'Request', kind: 'step' },
    { id: 'b', label: 'OK?', kind: 'decision' },
    { id: 'c', label: 'Done', kind: 'end' },
    { id: 'd', label: 'Wait', kind: 'step' }
  ],
  edges: [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'c', label: 'yes' },
    { from: 'b', to: 'd', label: 'no' },
    { from: 'd', to: 'a', label: 'retry' }
  ]
}

test('valid traces, flows and compares parse; "none" and junk give no visual', () => {
  const trace = parseVisual({
    kind: 'trace',
    rows: [{ line: 3, what: 'Loop starts', values: 'i=0' }]
  })
  assert.equal(trace?.kind, 'trace')
  assert.equal(trace?.kind === 'trace' ? trace.rows[0]!.line : '', '3')
  assert.equal(parseVisual(FLOW)?.kind, 'flow')
  assert.equal(parseVisual(JSON.stringify(FLOW))?.kind, 'flow')
  const compare = parseVisual({
    kind: 'compare',
    left: { label: 'Before', code: 'a()' },
    right: { label: 'After', code: 'await a()' }
  })
  assert.equal(compare?.kind, 'compare')
  for (const junk of [{ kind: 'none' }, '{not json', null, 7, [], { kind: 'pie' }]) {
    assert.equal(parseVisual(junk), undefined)
  }
})

test('oversized or inconsistent visuals are dropped whole, never cut down', () => {
  const rows = Array.from({ length: MAX_TRACE_ROWS + 1 }, (_, i) => ({ what: `step ${i}` }))
  assert.equal(parseVisual({ kind: 'trace', rows }), undefined)
  assert.equal(parseVisual({ kind: 'trace', rows: [{ what: '' }] }), undefined)
  const nodes = Array.from({ length: MAX_FLOW_NODES + 1 }, (_, i) => ({
    id: `n${i}`,
    label: `N${i}`
  }))
  assert.equal(parseVisual({ kind: 'flow', nodes, edges: [] }), undefined)
  assert.equal(
    parseVisual({ ...FLOW, edges: [...FLOW.edges, { from: 'a', to: 'missing' }] }),
    undefined
  )
  assert.equal(
    parseVisual({ ...FLOW, nodes: [...FLOW.nodes, { id: 'a', label: 'Duplicate' }] }),
    undefined
  )
  const long = Array.from({ length: 60 }, (_, i) => `line ${i}`).join('\n')
  assert.equal(
    parseVisual({ kind: 'compare', left: { code: long }, right: { code: 'x' } }),
    undefined
  )
})

test('a lesson with a broken visual still parses, just without the picture', () => {
  const base = {
    title: 'T',
    whatItDoes: 'Does a thing.',
    whyThisWay: 'Because.',
    concepts: [],
    steps: [],
    cards: []
  }
  const draft = parseLessonDraft(
    JSON.stringify({ ...base, visual: { kind: 'trace', rows: 'oops' } })
  )
  assert.equal(draft.lesson.title, 'T')
  assert.equal(draft.lesson.visual, undefined)
  const withFlow = parseLessonDraft(JSON.stringify({ ...base, visual: FLOW }))
  assert.equal(withFlow.lesson.visual?.kind, 'flow')
})

test('flow layout is deterministic: start node first, breadth-first, loops become branches', () => {
  const visual = parseVisual(FLOW)
  assert.ok(visual && visual.kind === 'flow')
  if (visual?.kind !== 'flow') {
    return
  }
  const rows = layoutFlow(visual.nodes, visual.edges)
  const again = layoutFlow(visual.nodes, visual.edges)
  assert.deepEqual(rows, again)
  // "a" has an incoming edge (the retry), so the first listed node starts the chart.
  assert.deepEqual(
    rows.map((r) => r.id),
    ['a', 'b', 'c', 'd']
  )
  assert.ok(rows[0]!.continues)
  assert.deepEqual(rows[1]!.branches, [
    { label: 'yes', to: 'Done', step: 3 },
    { label: 'no', to: 'Wait', step: 4 }
  ])
  assert.ok(!rows[1]!.continues)
  assert.deepEqual(rows[3]!.branches, [{ label: 'retry', to: 'Request', step: 1 }])
  // Unreachable nodes are kept, in listed order, after the reachable ones.
  const island = layoutFlow(
    [...visual.nodes, { id: 'z', label: 'Island', kind: 'step' }],
    visual.edges
  )
  assert.equal(island.at(-1)!.id, 'z')
})

test('the library visuals and the sample trace are all valid', () => {
  for (const id of [
    'async-await',
    'try-catch',
    'retry-backoff',
    'recursion',
    'debounce-throttle',
    'react-effects'
  ]) {
    const visual = conceptVisual(id)
    assert.ok(visual, id)
    assert.deepEqual(parseVisual(JSON.parse(JSON.stringify(visual))), visual, id)
  }
  assert.deepEqual(parseVisual(JSON.parse(JSON.stringify(SAMPLE_TRACE))), SAMPLE_TRACE)
})
