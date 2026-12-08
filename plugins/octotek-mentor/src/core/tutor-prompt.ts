// The concept tutor's prompt. Grounded in the library entry and the learner's own code, pitched
// at their level: direct when asked to explain, Socratic for quizzes and "why" questions.
import { LEVEL_VOICE } from './lesson-prompt'
import { QUIZ_LENGTH } from './tutor'
import type { Level, TutorAction, TutorMessage, TutorQuiz } from './types'
import { VISUAL_GUIDE } from './visual'

export type TutorConcept = {
  name: string
  summary: string
  why?: string
  pitfall?: string
}

export type TutorRequest = {
  concept: TutorConcept
  level: Level
  /** Up to two snippets of the learner's own code that use the concept. */
  snippets: { file: string; language: string; code: string }[]
  history: TutorMessage[]
  action: TutorAction
  text: string
  /** The quiz in progress when the learner sends an answer; a quiz action starts one. */
  quiz?: TutorQuiz
}

const SYSTEM = `You are a patient, encouraging programming tutor inside a code editor. You teach one concept at a time, the way a good tutor on a learning platform does: short, concrete, honest. Use Markdown, inline code for identifiers and small fenced code blocks. Never invent APIs. Keep each reply under 200 words unless an example needs more.`

const ACTION_RULES: Record<Exclude<TutorAction, 'ask' | 'quiz'>, string> = {
  simple:
    'Explain the concept as simply as possible: one everyday analogy, then one tiny code example, then one sentence on why it matters. Be direct.',
  example:
    "Show one new, short example of the concept that is different from the learner's code (another situation where it is used), and say in one sentence what to notice. Be direct.",
  'when-not':
    'Explain when NOT to use the concept: 2-3 concrete situations where it is the wrong tool, and what to use instead. Be direct.',
  compare:
    'The learner wants the concept compared with something (named in their message). Give a short side-by-side: what each is for, one key difference, and when to pick each. Prefer a "compare" visual if code makes the difference clear.',
  visual:
    "Explain the concept with a visual: pick the trace, flow or compare that shows it best (use the learner's code when it fits), and keep the text to a few sentences that point at the picture."
}

const QUIZ_START = `Start a ${QUIZ_LENGTH}-question quiz on this concept. Ask question 1 of ${QUIZ_LENGTH} only, and do not give the answer. Mix question types across the quiz: a concept question, and when code is involved "predict the output" (show a short snippet and ask what it prints or returns) or "trace the value" (ask what a variable holds after a given step). End with the question.`

function quizAnswerRule(quiz: TutorQuiz): string {
  const last = quiz.step >= QUIZ_LENGTH
  const next = last
    ? `then wrap up: the score out of ${QUIZ_LENGTH} and one thing to review`
    : `then ask question ${quiz.step + 1} of ${QUIZ_LENGTH} (a different type from before) without its answer`
  const wrong =
    quiz.attempts === 0
      ? 'If it is wrong: say so kindly, give ONE hint that points toward the answer without revealing it, and ask them to try again. Do not move on.'
      : `If it is still wrong: reveal the answer with a short explanation, ${next}.`
  return [
    `The learner is answering quiz question ${quiz.step} of ${QUIZ_LENGTH}${quiz.attempts ? ' (second try, after a hint)' : ''}.`,
    `If it is right or partly right: say what was right, fix what was missing in one sentence, ${next}.`,
    wrong,
    'Put your grade in the JSON block as "grade": "correct", "partial" or "incorrect".'
  ].join(' ')
}

const ASK_RULE =
  "Answer the learner's question. If they ask WHY something works or is done a certain way and have not tried to answer yet in this conversation, be Socratic: ask what they think, with one hint, and keep the full answer for their reply. If they already tried, or asked for an explanation, answer directly."

const JSON_TAIL = `End your reply with one fenced \`\`\`json block (it is hidden from the learner) holding:
- "card": {"front": "a recall question", "back": "its short answer"} that captures the key idea of this reply, for spaced review;
- "visual": optional, only when a picture explains it better than words;
- "grade": only when grading a quiz answer.
${VISUAL_GUIDE}`

function conversation(history: TutorMessage[]): string {
  return history
    .map((m) => `${m.role === 'learner' ? 'Learner' : 'Tutor'}: ${m.text.slice(0, 1500)}`)
    .join('\n\n')
}

export function buildTutorPrompt(request: TutorRequest): string {
  const { concept } = request
  const rule =
    request.action === 'quiz'
      ? QUIZ_START
      : request.quiz
        ? quizAnswerRule(request.quiz)
        : request.action === 'ask'
          ? ASK_RULE
          : ACTION_RULES[request.action]
  const snippets = request.snippets
    .slice(0, 2)
    .map((s) => `From ${s.file}:\n\`\`\`${s.language}\n${s.code.slice(0, 2500)}\n\`\`\``)
    .join('\n\n')
  return [
    SYSTEM,
    LEVEL_VOICE[request.level],
    `Concept: ${concept.name}\n${concept.summary}${concept.why ? `\nWhy it is used: ${concept.why}` : ''}${concept.pitfall ? `\nCommon mistake: ${concept.pitfall}` : ''}`,
    snippets ? `Where the learner met it in their own project:\n${snippets}` : '',
    request.history.length ? `Conversation so far:\n${conversation(request.history)}` : '',
    `Your task now: ${rule}`,
    request.text.trim() ? `Learner: ${request.text.trim().slice(0, 1500)}` : '',
    JSON_TAIL
  ]
    .filter(Boolean)
    .join('\n\n')
}
