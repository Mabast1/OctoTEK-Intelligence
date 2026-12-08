import { CONCEPTS } from './concepts'
import { VISUAL_GUIDE } from './visual'
import type { Stage } from './mastery'
import type { Lesson, LessonMode, Level, Snippet } from './types'

export type LessonRequest = {
  snippet: Snippet
  level: Level
  mode: LessonMode
  /** Detected concepts with the learner's stage for each. */
  detected: { id: string; stage: Stage }[]
  /** Concepts the learner already knows well: mention briefly at most. */
  mastered: string[]
  goals: string
  task?: string
}

export const LEVEL_VOICE: Record<Level, string> = {
  beginner:
    'The learner is new to programming. Define every term the first time it appears, use plain words, and prefer concrete analogies to jargon.',
  intermediate:
    'The learner can read and write everyday code. Skip the basics; focus on why the code is shaped this way and the trade-offs behind it.',
  advanced:
    'The learner is experienced. Be brief; focus on design trade-offs, edge cases, performance and what a senior reviewer would notice.'
}

export function numberLines(code: string, start = 1): string {
  const lines = code.split('\n')
  const width = String(start + lines.length - 1).length
  return lines.map((line, i) => `${String(start + i).padStart(width, ' ')} | ${line}`).join('\n')
}

export const LESSON_SYSTEM = `You are a patient senior engineer mentoring a developer who directs AI coding agents. The agent just changed real code in the learner's project. Turn that change into a short, accurate lesson grounded in learning science:
- Worked example with subgoal labels: break the code into 2-5 named steps ("Validate the input", "Retry on failure") that say what each part achieves, each tied to its line numbers.
- Explain why, not just what: the design reason, the trade-off, and what would go wrong with the naive approach.
- PRIMM: a "predict" question the learner answers before reading the explanation, about behavior visible in this exact code (what it returns, what happens on bad input, which runs first). Never a trivia question.
- Retrieval practice: 2-3 review cards whose answers come from this code, not general trivia.
Rules: only explain what is in the snippet; quote line numbers; never invent APIs or behavior you cannot see; if the code's purpose is unclear, say what it appears to do. Keep every field short and concrete. Use Markdown inline code for identifiers. Reply with one JSON object and nothing else.`

const SHAPE = `{
  "title": "what the learner will learn, <= 70 chars, e.g. 'Retrying a fetch with exponential backoff'",
  "concepts": [{ "id": "catalog id or new-kebab-id", "name": "short name", "summary": "one sentence, only for new ids" }],
  "predict": { "question": "...", "answer": "..." },
  "whatItDoes": "2-4 sentences",
  "whyThisWay": "2-5 sentences: the reasoning and the trade-off",
  "steps": [{ "label": "subgoal, <= 6 words", "lines": "3-7", "detail": "1-2 sentences" }],
  "pitfalls": ["one sentence each, 1-3 items"],
  "tryIt": "one small modification the learner could make to check their understanding",
  "alternatives": "1-2 sentences on another way to write it and when that is better",
  "cards": [{ "kind": "recall | predict | explain | spot-bug", "concept": "concept id", "prompt": "...", "answer": "...", "code": "optional short code the card shows" }]
}`

export function buildLessonPrompt(request: LessonRequest): string {
  const { snippet } = request
  const catalog = CONCEPTS.map((c) => `${c.id} (${c.name})`).join(', ')
  const detected = request.detected.length
    ? request.detected.map((d) => `${d.id} [${d.stage}]`).join(', ')
    : 'none detected automatically'
  const fading =
    request.mode === 'faded'
      ? 'The learner already knows most of these concepts: keep whatItDoes to one sentence, give at most 3 steps, and make the predict question harder (an edge case).'
      : 'Some concepts here are new to the learner: give a full worked example.'
  const parts = [
    LEVEL_VOICE[request.level],
    fading,
    request.mastered.length
      ? `Already mastered (mention only if essential): ${request.mastered.join(', ')}.`
      : '',
    request.goals.trim() ? `The learner's goals: ${request.goals.trim()}` : '',
    request.task ? `The agent's task: ${request.task}` : '',
    `Detected concepts with the learner's stage: ${detected}.`,
    `Use these catalog ids when a concept fits: ${catalog}.`,
    `File: ${snippet.file} (${snippet.language})`,
    snippet.before
      ? `Code before the change:\n\`\`\`\n${snippet.before.slice(0, 4000)}\n\`\`\``
      : '',
    `Code after the change (line numbers on the left):\n\`\`\`\n${numberLines(snippet.code)}\n\`\`\``,
    `Reply with JSON in exactly this shape:\n${SHAPE}`,
    `You may add one more field:\n${VISUAL_GUIDE}`
  ]
  return parts.filter(Boolean).join('\n\n')
}

export function buildFollowUpPrompt(lesson: Lesson, question: string, level: Level): string {
  const history = lesson.qa
    .slice(-3)
    .map((qa) => `Q: ${qa.question}\nA: ${qa.answer}`)
    .join('\n\n')
  return [
    'You are a patient senior engineer mentoring a developer. Answer their follow-up question about this lesson in under 180 words, with Markdown. Ground the answer in the code; if it is outside what the code shows, say so and answer generally. Reply with the answer only.',
    LEVEL_VOICE[level],
    `Lesson: ${lesson.title}\n${lesson.whatItDoes}\n${lesson.whyThisWay}`,
    `File: ${lesson.snippet.file}\n\`\`\`\n${numberLines(lesson.snippet.code)}\n\`\`\``,
    history ? `Earlier questions:\n${history}` : '',
    `Question: ${question}`
  ]
    .filter(Boolean)
    .join('\n\n')
}
