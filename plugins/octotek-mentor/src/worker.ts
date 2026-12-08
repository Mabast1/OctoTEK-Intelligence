// OctoTEK Mentor's worker: watches what agents change, turns the most teachable piece of each
// turn into a lesson, and keeps the learner's concepts and review cards in plugin storage.
import type { JsonValue } from 'orca'
import type { OrcaWorkerApi } from 'orca/worker'
import type { ChangedCode } from './core/diff'
import { pickChanges, rankChanges } from './core/select'
import { addLesson, lessonsToday, normalizeState, summarize } from './core/state'
import { DEFAULT_SETTINGS, type MentorSettings, type MentorState } from './core/types'
import {
  aiBlockedReason,
  applyPause,
  countAiUse,
  isPaused,
  pauseInfo,
  type PauseMode
} from './core/limits'
import { makeGenerator, ProviderError, type Generate } from './worker/ai'
import { isLocalPath, workingTreeChanges } from './worker/git'
import { API_KEY_SECRET, registerCommands, registerHandlers, type Mentor } from './worker/handlers'
import { readSettings } from './worker/settings'
import { writeLesson, type Job } from './worker/teach'
import { createTurnTracker, type FinishedTurn } from './worker/turns'

const STATE_KEY = 'state'

export default function activate(orca: OrcaWorkerApi): void {
  let state: MentorState | null = null
  let saving: Promise<void> = Promise.resolve()
  const queue: Job[] = []
  let running = false
  const log = (text: string) => orca.log(`[mentor] ${text}`)
  const busy = () => queue.length + (running ? 1 : 0)

  async function settings(): Promise<MentorSettings> {
    try {
      return readSettings((await orca.settings.get()) as Record<string, unknown>)
    } catch {
      return DEFAULT_SETTINGS
    }
  }

  async function load(): Promise<MentorState> {
    state ??= normalizeState(await orca.storage.get(STATE_KEY))
    return state
  }

  /** Applies a change, saves it in order, and tells open panels and the status bar. */
  async function commit(change: (current: MentorState) => MentorState): Promise<MentorState> {
    // A JSON round trip drops undefined fields, which storage refuses.
    const next = JSON.parse(JSON.stringify(change(await load()))) as MentorState
    state = next
    saving = saving
      .then(() => orca.storage.set(STATE_KEY, next as unknown as JsonValue))
      .catch((error) => log(`save failed: ${String(error)}`))
    await saving
    await announce()
    return next
  }

  async function announce(): Promise<void> {
    const current = await load()
    const summary = summarize(current, (await settings()).level, Date.now())
    const { newLessons, dueCards } = summary
    orca.panels.post('mentor.changed', { busy: busy(), newLessons, dueCards })
    const pause = pauseInfo(current, Date.now())
    const parts = [
      newLessons ? `${newLessons} new` : null,
      dueCards ? `${dueCards} to review` : null
    ]
    const counts = parts.filter(Boolean).join(', ')
    const pausedTip = pause?.indefinite
      ? 'Paused until you turn it back on: no AI requests, agent turns are not read.'
      : `Paused until ${new Date(pause?.until ?? 0).toLocaleString()}: no AI requests.`
    const tooltip = pause
      ? `${pausedTip} Resume with "Mentor: Resume" or from the Mentor panel.`
      : running
        ? 'Writing a lesson from the latest agent change…'
        : 'OctoTEK Mentor: lessons from your agents’ code'
    void orca.host
      .call('statusBar.update', {
        id: 'mentor',
        text: pause ? 'Mentor paused' : counts ? `Mentor: ${counts}` : 'Mentor',
        icon: pause ? 'pause' : 'lightbulb',
        tone: !pause && counts ? 'accent' : 'neutral',
        tooltip
      })
      .catch(() => undefined)
  }

  /** Every AI request goes through here: refused while paused or over the daily budget, and
   *  counted before it runs. The offline library returns null and never counts. */
  function generator(config: MentorSettings): Generate | null {
    const base = makeGenerator(config.provider, {
      model: config.model,
      customCommand: config.customCommand,
      apiKey: () => orca.secrets.get(API_KEY_SECRET).catch(() => null)
    })
    if (!base) {
      return null
    }
    return async (prompt, options) => {
      let blocked: string | null = null
      await commit((s) => {
        const now = Date.now()
        blocked = aiBlockedReason(s, config.dailyAiUses, now)
        return blocked ? s : countAiUse(s, now)
      })
      if (blocked) {
        throw new ProviderError(blocked, 'blocked')
      }
      return base(prompt, options)
    }
  }

  async function workspacePath(workspaceId: string): Promise<string | null> {
    try {
      const { workspaces } = await orca.host.call('workspace.list', {})
      const row = workspaces.find((w) => w.id === workspaceId)
      return row && isLocalPath(row.path, row.hostId) ? row.path : null
    } catch {
      return null
    }
  }

  async function taskTitle(turn: FinishedTurn): Promise<string | undefined> {
    if (!turn.workspaceId) {
      return undefined
    }
    try {
      const { agents } = await orca.host.call('agents.list', { workspaceId: turn.workspaceId })
      const agent = agents.find((a) => a.terminalId === turn.terminalId) ?? agents[0]
      return agent?.task?.title ?? agent?.title ?? undefined
    } catch {
      return undefined
    }
  }

  async function pick(changes: ChangedCode[], count: number) {
    const config = await settings()
    const current = await load()
    const ranked = rankChanges(changes, {
      concepts: current.concepts,
      level: config.level,
      goals: config.learningGoals,
      skipGlobs: config.skipPaths.split('\n')
    })
    return pickChanges(ranked, count)
  }

  async function teach(job: Job): Promise<void> {
    const config = await settings()
    const now = Date.now()
    const written = await writeLesson(job, {
      state: await load(),
      config,
      generate: generator(config),
      now
    })
    if (written.error) {
      log(`provider failed, wrote the lesson offline: ${written.error}`)
    }
    await commit((s) => {
      const next = addLesson(s, written.lesson, written.cards, written.newConcepts, now)
      return written.error ? { ...next, lastError: { message: written.error, at: now } } : next
    })
    if (config.notify) {
      const title = 'New lesson from your agent'
      void orca.host
        .call('notifications.show', { title, body: written.lesson.title })
        .catch(() => undefined)
    }
  }

  async function pump(): Promise<void> {
    if (running) {
      return
    }
    running = true
    try {
      for (let job = queue.shift(); job; job = queue.shift()) {
        await announce()
        await teach(job).catch((error) => log(`lesson failed: ${String(error)}`))
      }
    } finally {
      running = false
      await announce()
    }
  }

  async function onTurnFinished(turn: FinishedTurn): Promise<void> {
    const config = await settings()
    const current = await load()
    if (!config.enabled || isPaused(current, Date.now())) {
      return
    }
    const room = Math.min(
      config.lessonsPerTurn,
      config.dailyLessonCap - lessonsToday(current, Date.now()) - queue.length
    )
    if (room <= 0) {
      return
    }
    const task = await taskTitle(turn)
    for (const candidate of await pick(turn.changes, room)) {
      queue.push({ candidate, workspaceId: turn.workspaceId, agent: turn.agent, task })
    }
    void pump()
  }

  const tracker = createTurnTracker({
    gitFallback: async () => (await settings()).gitFallback,
    workspacePath,
    onFinished: (turn) => void onTurnFinished(turn).catch((e) => log(`turn failed: ${String(e)}`))
  })

  /** Teaches from the newest unfinished turn, or the focused workspace's uncommitted changes. */
  async function explainLatest(): Promise<string> {
    if (isPaused(await load(), Date.now())) {
      return 'Mentor is paused. Resume it to get new lessons.'
    }
    let turn = tracker.takeLatest()
    if (!turn) {
      const context = await orca.host.call('workspace.readContext', {}).catch(() => null)
      const workspaceId = context?.workspaceId ?? null
      const path = workspaceId ? await workspacePath(workspaceId) : null
      if (!path) {
        return 'Open a local workspace with uncommitted changes, or wait for an agent to edit code.'
      }
      try {
        turn = { workspaceId, agent: null, changes: await workingTreeChanges(path) }
      } catch {
        return 'This workspace is not a Git repository, so there is no change to explain yet.'
      }
    }
    const [best] = await pick(turn.changes, 1)
    if (!best) {
      return 'Nothing teachable changed yet: only config, lockfiles or tiny edits.'
    }
    queue.push({ candidate: best, workspaceId: turn.workspaceId, agent: turn.agent })
    void pump()
    return `Writing a lesson about ${best.change.file.split(/[\\/]/).pop()}…`
  }

  async function pause(mode: PauseMode) {
    const next = await commit((s) => applyPause(s, mode, Date.now()))
    if (isPaused(next, Date.now())) {
      // Why: a paused Mentor reads nothing, so half-captured turns are dropped, not resumed later.
      tracker.dispose()
      queue.length = 0
    }
    return pauseInfo(next, Date.now())
  }

  const mentor: Mentor = { load, commit, settings, generator, busy, explainLatest, pause }
  // While paused, agent turns are not even read. `state` is loaded at start, so this stays sync.
  const reading = () => !(state && isPaused(state, Date.now()))
  orca.hooks.on('agent.tool.after', (event) => {
    if (reading()) {
      tracker.onToolCall(event)
    }
  })
  orca.events.on('agent.status.changed', async (event) => {
    if (reading()) {
      await tracker.onStatus(event)
    }
  })
  registerHandlers(orca, mentor)
  registerCommands(orca, mentor)
  orca.settings.onDidChange(() => void announce())
  void load().then(() => announce())
}

export function deactivate(): void {
  // Turn timers live in the tracker; a stopped worker process drops them with everything else.
}
