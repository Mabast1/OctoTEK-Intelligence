// Hand-written visuals for core concepts, so the offline library and concept pages have pictures
// too. Each one shows a shape that is hard to see in text: an order of events, a loop or a branch.
import type { Visual } from './visual'

const VISUALS: Record<string, Visual> = {
  'async-await': {
    kind: 'trace',
    title: 'What runs when: await pauses only this function',
    rows: [
      { step: 1, line: '1', what: 'Call `load()`; it runs until the first `await`', values: '' },
      {
        step: 2,
        line: '2',
        what: '`fetch` starts; `load` pauses and returns a promise',
        values: 'user = (pending)'
      },
      {
        step: 3,
        line: '9',
        what: 'The caller keeps running: "after load()" is logged',
        values: ''
      },
      {
        step: 4,
        line: '2',
        what: 'The response arrives; `load` resumes after the `await`',
        values: 'user = {id: 7}'
      },
      {
        step: 5,
        line: '3',
        what: "`load` returns; the caller's `await` resolves",
        values: 'result = {id: 7}'
      }
    ]
  },
  'try-catch': {
    kind: 'flow',
    title: 'How control moves through try / catch / finally',
    nodes: [
      { id: 'try', label: 'Run the try block', kind: 'step' },
      { id: 'threw', label: 'Did something throw?', kind: 'decision' },
      { id: 'catch', label: 'Run catch with the error', kind: 'step' },
      { id: 'finally', label: 'Run finally (always)', kind: 'step' },
      { id: 'done', label: 'Continue after the block', kind: 'end' }
    ],
    edges: [
      { from: 'try', to: 'threw' },
      { from: 'threw', to: 'catch', label: 'yes' },
      { from: 'threw', to: 'finally', label: 'no' },
      { from: 'catch', to: 'finally' },
      { from: 'finally', to: 'done' }
    ]
  },
  'retry-backoff': {
    kind: 'flow',
    title: 'A retry loop with backoff',
    nodes: [
      { id: 'call', label: 'Make the request', kind: 'step' },
      { id: 'ok', label: 'Did it succeed?', kind: 'decision' },
      { id: 'left', label: 'Attempts left?', kind: 'decision' },
      { id: 'wait', label: 'Wait longer each time', kind: 'step' },
      { id: 'return', label: 'Return the result', kind: 'end' },
      { id: 'throw', label: 'Throw the last error', kind: 'end' }
    ],
    edges: [
      { from: 'call', to: 'ok' },
      { from: 'ok', to: 'return', label: 'yes' },
      { from: 'ok', to: 'left', label: 'no' },
      { from: 'left', to: 'wait', label: 'yes' },
      { from: 'left', to: 'throw', label: 'no' },
      { from: 'wait', to: 'call', label: 'try again' }
    ]
  },
  recursion: {
    kind: 'trace',
    title: 'factorial(3): calls go down, results come back up',
    rows: [
      { step: 1, line: '2', what: 'factorial(3): n is not 1, so call factorial(2)', values: 'n=3' },
      { step: 2, line: '2', what: 'factorial(2): call factorial(1)', values: 'n=2' },
      { step: 3, line: '1', what: 'factorial(1): base case, return 1', values: 'n=1 → 1' },
      { step: 4, line: '2', what: 'Back in factorial(2): 2 × 1', values: 'n=2 → 2' },
      { step: 5, line: '2', what: 'Back in factorial(3): 3 × 2', values: 'n=3 → 6' }
    ]
  },
  'debounce-throttle': {
    kind: 'trace',
    title: 'Debounce at 300 ms: only the last keystroke fires',
    rows: [
      { step: 1, line: '', what: 'Key "r" at 0 ms: start a 300 ms timer', values: 'timer → 300' },
      {
        step: 2,
        line: '',
        what: 'Key "re" at 120 ms: cancel, restart the timer',
        values: 'timer → 420'
      },
      {
        step: 3,
        line: '',
        what: 'Key "rea" at 250 ms: cancel, restart again',
        values: 'timer → 550'
      },
      {
        step: 4,
        line: '',
        what: 'No key for 300 ms: the timer fires once',
        values: 'search("rea")'
      }
    ]
  },
  'react-effects': {
    kind: 'flow',
    title: 'The effect cycle',
    nodes: [
      { id: 'render', label: 'Component renders', kind: 'step' },
      { id: 'paint', label: 'React updates the screen', kind: 'step' },
      { id: 'deps', label: 'Did a dependency change?', kind: 'decision' },
      { id: 'cleanup', label: 'Run the previous cleanup', kind: 'step' },
      { id: 'effect', label: 'Run the effect', kind: 'step' },
      { id: 'idle', label: 'Wait for the next render', kind: 'end' }
    ],
    edges: [
      { from: 'render', to: 'paint' },
      { from: 'paint', to: 'deps' },
      { from: 'deps', to: 'cleanup', label: 'yes' },
      { from: 'deps', to: 'idle', label: 'no' },
      { from: 'cleanup', to: 'effect' },
      { from: 'effect', to: 'idle' }
    ]
  }
}

/** A library visual for a concept, when one is written. */
export function conceptVisual(conceptId: string): Visual | undefined {
  return VISUALS[conceptId]
}

/** The first library visual among a lesson's concepts. */
export function firstConceptVisual(conceptIds: readonly string[]): Visual | undefined {
  for (const id of conceptIds) {
    const visual = VISUALS[id]
    if (visual) {
      return visual
    }
  }
  return undefined
}

/** The sample lesson's trace: `fetchWithRetry` meeting two server errors, then a success. */
export const SAMPLE_TRACE: Visual = {
  kind: 'trace',
  title: 'fetchWithRetry(url) when the server fails twice',
  rows: [
    { step: 1, line: '3', what: 'Start attempt 1', values: 'attempt=1' },
    {
      step: 2,
      line: '5-7',
      what: 'Server answers 503: remember it, keep looping',
      values: 'lastError=503'
    },
    { step: 3, line: '12-13', what: 'Wait before the next try', values: 'delay≈200 ms' },
    { step: 4, line: '3-7', what: 'Attempt 2 also gets 503', values: 'attempt=2, lastError=503' },
    { step: 5, line: '12-13', what: 'Wait twice as long', values: 'delay≈400 ms' },
    {
      step: 6,
      line: '3-6',
      what: 'Attempt 3 gets 200: return the response',
      values: 'attempt=3, status=200'
    }
  ]
}
