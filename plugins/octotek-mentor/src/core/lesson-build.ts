import { conceptById, slugifyConcept } from './concepts'
import type { Detection } from './detect'
import { newCardFields } from './srs'
import { firstConceptVisual } from './concept-visuals'
import { parseVisual } from './visual'
import type { Card, CardKind, Lesson, LessonMode, LessonStep, Snippet } from './types'

const CARD_KINDS: readonly CardKind[] = ['recall', 'predict', 'explain', 'spot-bug', 'parsons']

export type NewConcept = { id: string; name: string; summary: string }

export type LessonDraft = {
  lesson: Omit<Lesson, 'id' | 'createdAt' | 'snippet' | 'mode' | 'generatedBy' | 'status' | 'qa'>
  cards: Omit<Card, 'id' | 'lessonId' | 'due' | 'interval' | 'ease' | 'reps' | 'lapses'>[]
  newConcepts: NewConcept[]
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** The first balanced top-level JSON object in a model reply, ignoring fences and prose. */
export function extractJsonObject(reply: string): unknown {
  const start = reply.indexOf('{')
  if (start === -1) {
    throw new Error('The model reply had no JSON object.')
  }
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < reply.length; i++) {
    const ch = reply[i]
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }
    if (ch === '"') {
      inString = true
    } else if (ch === '{') {
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0) {
        return JSON.parse(reply.slice(start, i + 1))
      }
    }
  }
  throw new Error('The model reply had an unfinished JSON object.')
}

function stepLabel(step: Record<string, unknown>): LessonStep | null {
  const label = text(step.label, 80)
  const detail = text(step.detail, 600)
  if (!label || !detail) {
    return null
  }
  const lines = text(step.lines, 20)
  return { label: lines ? `${label} (lines ${lines})` : label, detail }
}

/** Validates a model's lesson JSON, keeping what is usable and refusing what is not. */
export function parseLessonDraft(reply: string): LessonDraft {
  const data = record(extractJsonObject(reply))
  if (!data) {
    throw new Error('The model reply was not a JSON object.')
  }
  const title = text(data.title, 90)
  const whatItDoes = text(data.whatItDoes, 1500)
  const whyThisWay = text(data.whyThisWay, 2000)
  if (!title || !whatItDoes || !whyThisWay) {
    throw new Error('The lesson was missing a title or its explanation.')
  }

  const newConcepts: NewConcept[] = []
  const concepts: string[] = []
  for (const item of Array.isArray(data.concepts) ? data.concepts.slice(0, 5) : []) {
    const entry = record(item)
    const rawId = entry ? text(entry.id, 60) : text(item, 60)
    const name = entry ? text(entry.name, 60) : ''
    const id = conceptById(rawId) ? rawId : slugifyConcept(rawId || name)
    if (!id || concepts.includes(id)) {
      continue
    }
    concepts.push(id)
    if (!conceptById(id)) {
      newConcepts.push({ id, name: name || rawId, summary: entry ? text(entry.summary, 300) : '' })
    }
  }

  const predictData = record(data.predict)
  const predict =
    predictData && text(predictData.question, 400) && text(predictData.answer, 800)
      ? { question: text(predictData.question, 400), answer: text(predictData.answer, 800) }
      : undefined

  const steps = (Array.isArray(data.steps) ? data.steps : [])
    .map((s) => record(s))
    .filter((s): s is Record<string, unknown> => s !== null)
    .map(stepLabel)
    .filter((s): s is LessonStep => s !== null)
    .slice(0, 6)

  const pitfalls = (Array.isArray(data.pitfalls) ? data.pitfalls : [])
    .map((p) => text(p, 400))
    .filter(Boolean)
    .slice(0, 4)

  const cards: LessonDraft['cards'] = []
  for (const item of Array.isArray(data.cards) ? data.cards.slice(0, 4) : []) {
    const card = record(item)
    if (!card) {
      continue
    }
    const prompt = text(card.prompt, 600)
    const answer = text(card.answer, 1200)
    if (!prompt || !answer) {
      continue
    }
    const kind = CARD_KINDS.includes(card.kind as CardKind) ? (card.kind as CardKind) : 'recall'
    const concept = text(card.concept, 60)
    const code = text(card.code, 2000)
    cards.push({
      kind,
      conceptId: concepts.includes(concept) ? concept : (concepts[0] ?? null),
      prompt,
      answer,
      ...(code ? { code } : {})
    })
  }

  return {
    lesson: {
      title,
      concepts,
      predict,
      whatItDoes,
      whyThisWay,
      steps,
      pitfalls,
      tryIt: text(data.tryIt, 600) || undefined,
      alternatives: text(data.alternatives, 800) || undefined,
      // Why parsed apart: a malformed visual is dropped, the lesson still stands.
      visual: parseVisual(data.visual)
    },
    cards,
    newConcepts
  }
}

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path
}

function codeLine(code: string, line: number): string {
  return (code.split('\n')[line - 1] ?? '').trim()
}

/** A lesson built from the concept library alone, for when no AI provider is available. */
export function offlineDraft(
  snippet: Snippet,
  detections: Detection[],
  mode: LessonMode
): LessonDraft {
  const known = detections.filter((d) => conceptById(d.id)).slice(0, 3)
  const name = fileName(snippet.file)
  const primary = known[0] ? conceptById(known[0].id) : undefined
  const title = primary ? `${primary.name} in ${name}` : `A change to ${name}`
  const concepts = known.map((d) => d.id)
  const steps: LessonStep[] = known.map((d) => {
    const concept = conceptById(d.id)!
    const line = codeLine(snippet.code, d.firstLine)
    return {
      label: `${concept.name} (line ${d.firstLine})`,
      detail: `${line ? `\`${line.slice(0, 100)}\`: ` : ''}${concept.summary}`
    }
  })
  const whyThisWay = known.length
    ? known.map((d) => `**${conceptById(d.id)!.name}.** ${conceptById(d.id)!.why}`).join('\n\n')
    : 'Connect an AI provider in Settings to get an explanation of why this code is written this way.'
  const whatItDoes =
    mode === 'faded'
      ? 'You have seen these ideas before. Before opening the steps, explain to yourself what this code does and why.'
      : `The agent ${snippet.before ? 'changed' : 'wrote'} ${name}. Read it top to bottom, then open the steps to see the ideas it uses.`
  const cards: LessonDraft['cards'] = known.slice(0, 2).map((d) => {
    const concept = conceptById(d.id)!
    return {
      kind: 'explain' as const,
      conceptId: d.id,
      prompt: `In your own words: what does ${concept.name} do on line ${d.firstLine}, and why is it used here?`,
      answer: `${concept.summary}\n\n**Why:** ${concept.why}\n\n**Watch out:** ${concept.pitfall}`,
      code: snippet.code
        .split('\n')
        .slice(Math.max(0, d.firstLine - 3), d.firstLine + 3)
        .join('\n')
    }
  })
  return {
    lesson: {
      title,
      concepts,
      predict: {
        question: 'Before reading on: in one sentence, what problem does this code solve?',
        answer:
          'Compare your sentence with the steps below. If you could not say it, read the code once more line by line.'
      },
      whatItDoes,
      whyThisWay,
      steps,
      pitfalls: known.map((d) => conceptById(d.id)!.pitfall),
      tryIt: primary
        ? `Find another place in this project that could use ${primary.name}, or explain why this one needed it.`
        : undefined,
      visual: firstConceptVisual(concepts)
    },
    cards,
    newConcepts: []
  }
}

/** A Parsons problem: the code's lines shuffled, to be put back in order in your head. */
export function parsonsCard(
  snippet: Snippet,
  conceptId: string | null,
  seed: number
): LessonDraft['cards'][number] | null {
  const lines = snippet.code
    .split('\n')
    .filter((line) => line.trim() && !/^\s*(\/\/|#|\*|\/\*)/.test(line))
  if (lines.length < 4) {
    return null
  }
  const start = Math.max(0, Math.floor(lines.length / 2) - 3)
  const block = lines.slice(start, start + 6).map((line) => line.trimEnd())
  if (new Set(block.map((l) => l.trim())).size < block.length) {
    return null
  }
  const order = shuffle(
    block.map((_, i) => i),
    seed
  )
  if (order.every((value, index) => value === index)) {
    order.reverse()
  }
  const letters = 'ABCDEF'
  const dedent = Math.min(...block.map((line) => line.match(/^\s*/)?.[0].length ?? 0))
  const shuffled = order
    .map((index, i) => `${letters[i]}: ${block[index]!.slice(dedent).trim()}`)
    .join('\n')
  const answer = block.map((_, original) => letters[order.indexOf(original)]).join(' ')
  return {
    kind: 'parsons',
    conceptId,
    prompt: 'These lines from the lesson are shuffled. What order do they go in, and why?',
    code: shuffled,
    answer: `**${answer}**\n\n\`\`\`\n${block.map((line) => line.slice(dedent)).join('\n')}\n\`\`\``
  }
}

function shuffle(items: number[], seed: number): number[] {
  const out = [...items]
  let state = seed >>> 0 || 1
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const j = state % (i + 1)
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export function materializeCards(
  drafts: LessonDraft['cards'],
  lesson: Pick<Lesson, 'id'>,
  snippet: Snippet,
  now: number,
  makeId: () => string
): Card[] {
  // Reviews start hours later, spread out: a gap before the first retrieval helps it stick.
  return drafts.map((draft, index) => ({
    ...draft,
    id: makeId(),
    lessonId: lesson.id,
    language: snippet.language,
    ...newCardFields(now, (index + 1) * 6 * 60 * 60 * 1000)
  }))
}
