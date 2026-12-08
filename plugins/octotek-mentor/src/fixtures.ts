// Seeded, made-up data for `plugin check` scenarios and screenshots. Never real project code.
import type { JsonValue } from 'orca'
import { detectConcepts } from './core/detect'
import { materializeCards, offlineDraft, parsonsCard } from './core/lesson-build'
import { SAMPLE_DRAFT, SAMPLE_SNIPPET } from './core/sample'
import {
  addLesson,
  dayKey,
  emptyState,
  normalizeState,
  reviewCard,
  setLessonStatus
} from './core/state'
import { appendMessages } from './core/tutor'
import type { Lesson, MentorState, Snippet } from './core/types'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const REACT_SNIPPET: Omit<Snippet, 'id' | 'capturedAt'> = {
  workspaceId: null,
  file: 'demo-app/src/components/SearchBox.tsx',
  language: 'tsx',
  agent: 'codex',
  source: 'tool',
  code: `export function SearchBox({ onSearch }: { onSearch: (query: string) => void }) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => onSearch(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query, onSearch])

  return (
    <input
      aria-label="Search"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
    />
  )
}`
}

export function sampleState(now: number): JsonValue {
  let state: MentorState = emptyState()
  let n = 0
  const id = (p: string) => `${p}_fixture_${n++}`

  const react: Snippet = { ...REACT_SNIPPET, id: id('s'), capturedAt: now - 2 * DAY }
  const detections = detectConcepts(react.code, react.language)
  const draft = offlineDraft(react, detections, 'worked')
  const reactLesson: Lesson = {
    ...draft.lesson,
    id: id('l'),
    createdAt: now - 2 * DAY,
    snippet: react,
    mode: 'worked',
    generatedBy: 'offline',
    status: 'new',
    qa: []
  }
  const reactCards = materializeCards(draft.cards, reactLesson, react, now - 2 * DAY, () => id('c'))
  state = addLesson(state, reactLesson, reactCards, [], now - 2 * DAY)
  state = setLessonStatus(state, reactLesson.id, 'understood', now - 2 * DAY)
  for (const card of reactCards) {
    state = reviewCard(state, card.id, 'good', now - DAY)
  }

  const sample: Snippet = { ...SAMPLE_SNIPPET, id: id('s'), capturedAt: now - HOUR }
  const lesson: Lesson = {
    ...SAMPLE_DRAFT.lesson,
    id: id('l'),
    createdAt: now - 20 * 60 * 1000,
    snippet: sample,
    mode: 'worked',
    generatedBy: 'ai',
    status: 'new',
    qa: []
  }
  const parsons = parsonsCard(sample, 'async-await', 7)
  const cards = materializeCards(
    parsons ? [...SAMPLE_DRAFT.cards, parsons] : SAMPLE_DRAFT.cards,
    lesson,
    sample,
    now - HOUR,
    () => id('c')
  )
  state = addLesson(
    state,
    lesson,
    cards.map((card) => ({ ...card, due: now - 1000 })),
    [],
    now - HOUR
  )
  state = {
    ...state,
    days: {
      ...state.days,
      [dayKey(now - DAY)]: { lessons: 1, reviews: 2 },
      [dayKey(now)]: { ...state.days[dayKey(now)]!, ai: 3 }
    }
  }
  return JSON.parse(JSON.stringify(state)) as JsonValue
}

function withState(now: number, change: (state: MentorState) => MentorState): JsonValue {
  const state = change(normalizeState(sampleState(now)))
  return JSON.parse(JSON.stringify(state)) as JsonValue
}

/** Mentor paused until the learner turns it back on. */
export function pausedState(now: number): JsonValue {
  return withState(now, (s) => ({ ...s, pausedUntil: null, pausedIndefinitely: true }))
}

/** A try/catch conversation with the tutor: an answer with a flowchart, then a quiz under way. */
export function tutorState(now: number): JsonValue {
  const at = now - 5 * 60 * 1000
  return withState(now, (s) =>
    appendMessages(
      s,
      'try-catch',
      [
        { id: 'm_fixture_1', role: 'learner', text: 'Show me visually', at, action: 'visual' },
        {
          id: 'm_fixture_2',
          role: 'tutor',
          text: 'In `fetchWithRetry`, a network failure jumps from `await fetch(url)` straight into `catch`, which stores it in `lastError` so the loop can try again.',
          at,
          action: 'visual',
          card: { front: 'Where does control go when `fetch` throws?', back: 'Into `catch`.' },
          savedCardId: 'c_fixture_saved',
          visual: {
            kind: 'flow',
            title: 'One attempt in fetchWithRetry',
            nodes: [
              { id: 'f', label: 'await fetch(url)', kind: 'step' },
              { id: 't', label: 'Did fetch throw?', kind: 'decision' },
              { id: 'c', label: 'catch: lastError = error', kind: 'step' },
              { id: 's', label: 'Status below 500?', kind: 'decision' },
              { id: 'r', label: 'Return the response', kind: 'end' },
              { id: 'n', label: 'Next attempt', kind: 'end' }
            ],
            edges: [
              { from: 'f', to: 't' },
              { from: 't', to: 'c', label: 'yes' },
              { from: 't', to: 's', label: 'no' },
              { from: 's', to: 'r', label: 'yes' },
              { from: 's', to: 'n', label: 'no' },
              { from: 'c', to: 'n' }
            ]
          }
        },
        { id: 'm_fixture_3', role: 'learner', text: 'Quiz me', at, action: 'quiz' },
        {
          id: 'm_fixture_4',
          role: 'tutor',
          text: '**Question 1 of 3 (predict the output).** What does this print?\n\n```ts\ntry {\n  JSON.parse("{")\n  console.log("a")\n} catch {\n  console.log("b")\n} finally {\n  console.log("c")\n}\n```',
          at,
          action: 'quiz'
        }
      ],
      { step: 1, attempts: 0, correct: 0 }
    )
  )
}
