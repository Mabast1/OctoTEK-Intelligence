// Seeded, made-up data for `plugin check` scenarios and screenshots. Never real project code.
import type { JsonValue } from 'orca'
import { detectConcepts } from './core/detect'
import { materializeCards, offlineDraft, parsonsCard } from './core/lesson-build'
import { SAMPLE_DRAFT, SAMPLE_SNIPPET } from './core/sample'
import { addLesson, dayKey, emptyState, reviewCard, setLessonStatus } from './core/state'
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
  state = { ...state, days: { ...state.days, [dayKey(now - DAY)]: { lessons: 1, reviews: 2 } } }
  return JSON.parse(JSON.stringify(state)) as JsonValue
}
