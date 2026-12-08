// What the panel and the command palette can ask the worker for.
import type { OrcaWorkerApi } from 'orca/worker'
import { conceptById } from '../core/concepts'
import { buildFollowUpPrompt } from '../core/lesson-prompt'
import { stageOf } from '../core/mastery'
import { dueCards, nextDue } from '../core/srs'
import {
  addLesson,
  addQa,
  conceptRows,
  dayKey,
  reviewCard,
  setLessonStatus,
  summarize
} from '../core/state'
import type { MentorSettings, MentorState } from '../core/types'
import type { MentorView, ReviewView } from '../protocol'
import type { Generate } from './ai'
import { sampleLesson } from './teach'

export const API_KEY_SECRET = 'anthropicApiKey'

export type Mentor = {
  load: () => Promise<MentorState>
  commit: (change: (state: MentorState) => MentorState) => Promise<MentorState>
  settings: () => Promise<MentorSettings>
  generator: (config: MentorSettings) => Generate | null
  busy: () => number
  explainLatest: () => Promise<string>
  pause: (minutes: number | null) => Promise<number | null>
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function view(orca: OrcaWorkerApi, mentor: Mentor, limit: number): Promise<MentorView> {
  const state = await mentor.load()
  const config = await mentor.settings()
  const now = Date.now()
  const hasApiKey = !!(await orca.secrets.get(API_KEY_SECRET).catch(() => null))
  const lessons = state.lessons.filter((l) => l.status !== 'dismissed').slice(0, limit)
  const concepts: MentorView['concepts'] = {}
  for (const id of new Set(lessons.flatMap((l) => l.concepts))) {
    const stat = state.concepts[id]
    const name = conceptById(id)?.name ?? stat?.custom?.name ?? id
    concepts[id] = { name, stage: stageOf(stat, config.level) }
  }
  return {
    lessons,
    concepts,
    dailyLessonCap: config.dailyLessonCap,
    totalLessons: state.lessons.length,
    summary: summarize(state, config.level, now),
    level: config.level,
    provider: config.provider,
    enabled: config.enabled,
    pausedUntil: state.pausedUntil !== null && state.pausedUntil > now ? state.pausedUntil : null,
    busy: mentor.busy(),
    lastError: state.lastError,
    hasApiKey
  }
}

function review(state: MentorState): ReviewView {
  const now = Date.now()
  return {
    due: dueCards(state.cards, now).slice(0, 20),
    nextDueAt: nextDue(state.cards, now),
    reviewedToday: state.days[dayKey(now)]?.reviews ?? 0
  }
}

export function registerHandlers(orca: OrcaWorkerApi, mentor: Mentor): void {
  const { panels } = orca
  panels.handle('mentor.view', async ({ limit }) =>
    view(orca, mentor, Math.max(1, Math.min(60, limit ?? 25)))
  )
  panels.handle('mentor.review', async () => review(await mentor.load()))
  panels.handle('mentor.grade', async ({ cardId, grade }) =>
    review(await mentor.commit((s) => reviewCard(s, cardId, grade, Date.now())))
  )
  panels.handle('mentor.setStatus', async ({ lessonId, status }) => {
    await mentor.commit((s) => setLessonStatus(s, lessonId, status, Date.now()))
    return { ok: true }
  })
  panels.handle('mentor.ask', async ({ lessonId, question }, { signal }) => {
    const lesson = (await mentor.load()).lessons.find((l) => l.id === lessonId)
    const asked = question.trim().slice(0, 1000)
    if (!lesson || !asked) {
      return { answer: '' }
    }
    const config = await mentor.settings()
    const generate = mentor.generator(config)
    if (!generate) {
      return {
        answer:
          'Follow-up questions need an AI provider. Pick one under Settings → Plugins → OctoTEK Mentor.'
      }
    }
    try {
      const prompt = buildFollowUpPrompt(lesson, asked, config.level)
      const answer = (await generate(prompt, { signal, timeoutMs: 110_000 })).trim()
      await mentor.commit((s) => addQa(s, lessonId, asked, answer, Date.now()))
      return { answer }
    } catch (error) {
      return { answer: `Could not get an answer: ${message(error)}` }
    }
  })
  panels.handle('mentor.openFile', async ({ lessonId }) => {
    const lesson = (await mentor.load()).lessons.find((l) => l.id === lessonId)
    const workspaceId = lesson?.snippet.workspaceId
    if (!lesson || !workspaceId) {
      return { opened: false, reason: 'This lesson is not tied to an open workspace.' }
    }
    try {
      await orca.host.call('editor.open', { workspaceId, path: lesson.snippet.file })
      return { opened: true }
    } catch (error) {
      return { opened: false, reason: message(error) }
    }
  })
  panels.handle('mentor.concepts', async () => {
    const config = await mentor.settings()
    return { rows: conceptRows(await mentor.load(), config.level) }
  })
  panels.handle('mentor.explainLatest', async () => ({ message: await mentor.explainLatest() }))
  panels.handle('mentor.pause', async ({ minutes }) => ({
    pausedUntil: await mentor.pause(minutes)
  }))
  panels.handle('mentor.setApiKey', async ({ key }) => {
    const trimmed = key?.trim() ?? ''
    await (trimmed
      ? orca.secrets.set(API_KEY_SECRET, trimmed)
      : orca.secrets.delete(API_KEY_SECRET))
    return { hasApiKey: trimmed !== '' }
  })
  panels.handle('mentor.sample', async () => {
    const now = Date.now()
    const { lesson, cards } = sampleLesson(now)
    await mentor.commit((s) => addLesson(s, lesson, cards, [], now))
    return { message: 'Added a sample lesson. Agent changes will appear the same way.' }
  })
}

export function registerCommands(orca: OrcaWorkerApi, mentor: Mentor): void {
  orca.commands.register('mentor.explainLatest', async () => mentor.explainLatest())
  orca.commands.register('mentor.pause', async () => {
    await mentor.pause(60)
    return 'Mentor is paused for an hour.'
  })
  orca.commands.register('mentor.resume', async () => {
    await mentor.pause(null)
    return 'Mentor is on again.'
  })
  orca.commands.register('mentor.summary', async () => {
    const config = await mentor.settings()
    const s = summarize(await mentor.load(), config.level, Date.now())
    const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
    return `${plural(s.newLessons, 'new lesson')}, ${plural(s.dueCards, 'card')} to review, ${s.streak}-day streak. Open the Mentor panel in the right sidebar.`
  })
}
