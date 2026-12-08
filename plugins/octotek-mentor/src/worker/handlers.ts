// What the panel and the command palette can ask the worker for.
import type { OrcaWorkerApi } from 'orca/worker'
import { conceptById } from '../core/concepts'
import {
  aiBlockedReason,
  aiUsesToday,
  pauseInfo,
  type PauseInfo,
  type PauseMode
} from '../core/limits'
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
import { registerTutorHandlers } from './tutor'
import { appendMessages } from '../core/tutor'
import { newId } from './settings'

export const API_KEY_SECRET = 'anthropicApiKey'

export type Mentor = {
  load: () => Promise<MentorState>
  commit: (change: (state: MentorState) => MentorState) => Promise<MentorState>
  settings: () => Promise<MentorSettings>
  generator: (config: MentorSettings) => Generate | null
  busy: () => number
  explainLatest: () => Promise<string>
  pause: (mode: PauseMode) => Promise<PauseInfo>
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
    paused: pauseInfo(state, now),
    aiUsesToday: aiUsesToday(state, now),
    dailyAiUses: config.dailyAiUses,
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
      return { answer: 'Type a question first.', saved: false }
    }
    const config = await mentor.settings()
    const blocked = aiBlockedReason(await mentor.load(), config.dailyAiUses, Date.now())
    if (blocked) {
      return { answer: blocked, saved: false }
    }
    const generate = mentor.generator(config)
    if (!generate) {
      return {
        answer:
          'Follow-up questions need an AI provider. Pick one under Settings → Plugins → OctoTEK Mentor.',
        saved: false
      }
    }
    try {
      const prompt = buildFollowUpPrompt(lesson, asked, config.level)
      const answer = (await generate(prompt, { signal, timeoutMs: 110_000 })).trim()
      const now = Date.now()
      const conceptId = lesson.concepts[0]
      await mentor.commit((s) => {
        const next = addQa(s, lessonId, asked, answer, now)
        // Why: a follow-up is part of learning its concept, so the concept's tutor sees it too.
        return conceptId
          ? appendMessages(next, conceptId, [
              {
                id: newId('m'),
                role: 'learner',
                text: `About "${lesson.title}": ${asked}`,
                at: now
              },
              { id: newId('m'), role: 'tutor', text: answer, at: now }
            ])
          : next
      })
      return { answer, saved: true }
    } catch (error) {
      return { answer: `Could not get an answer: ${message(error)}`, saved: false }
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
  panels.handle('mentor.pause', async ({ mode }) => ({ paused: await mentor.pause(mode) }))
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
  registerTutorHandlers(orca, mentor)
}

export function registerCommands(orca: OrcaWorkerApi, mentor: Mentor): void {
  orca.commands.register('mentor.explainLatest', async () => mentor.explainLatest())
  orca.commands.register('mentor.pause', async () => {
    await mentor.pause('hour')
    return 'Mentor is paused for an hour: no AI requests until then.'
  })
  orca.commands.register('mentor.pauseUntilTomorrow', async () => {
    await mentor.pause('tomorrow')
    return 'Mentor is paused until midnight: no AI requests until then.'
  })
  orca.commands.register('mentor.pauseIndefinitely', async () => {
    await mentor.pause('indefinite')
    return 'Mentor is paused until you turn it back on (Mentor: Resume). Reviews and past lessons still work.'
  })
  orca.commands.register('mentor.resume', async () => {
    await mentor.pause('resume')
    return 'Mentor is on again.'
  })
  orca.commands.register('mentor.summary', async () => {
    const config = await mentor.settings()
    const state = await mentor.load()
    const s = summarize(state, config.level, Date.now())
    const paused = pauseInfo(state, Date.now())
    const pausedLine = paused
      ? `Mentor is paused ${paused.indefinite ? 'until you turn it back on' : `until ${new Date(paused.until ?? 0).toLocaleString()}`}; run "Mentor: Resume" to turn it on. `
      : ''
    const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
    return `${pausedLine}${plural(s.newLessons, 'new lesson')}, ${plural(s.dueCards, 'card')} to review, ${s.streak}-day streak. Open the Mentor panel in the right sidebar.`
  })
}
