// A colleague's Stage in one call: what it is showing, which part is up, and whether its screen is
// being shared. The Stage page, the owner's desktop and the colleague's own voice all go through
// here, so they never disagree about what the call is looking at.
import type { Kv } from './kv'
import type { StageCue } from './stage-cues'
import { describeScene, parseScenes, renderScene, type StageScene } from './stage-scenes'

export type StageSharing = 'off' | 'starting' | 'on' | 'failed'

export type StageState = {
  scenes: StageScene[]
  index: number
  sharing: StageSharing
  /** Why sharing failed, in words the owner can act on. */
  problem?: string
  paused?: boolean
  updatedAt: number
}

/** What the Stage page is sent. */
export type StageFrame =
  | {
      type: 'stage'
      scenes: { html: string; label: string; kind: string }[]
      index: number
      paused: boolean
    }
  | { type: 'scene'; index: number }
  | { type: 'cue'; cue: StageCue; at: number }
  | { type: 'caption'; text: string; at: number; ms: number }
  | { type: 'pause'; paused: boolean }
  | { type: 'voice'; state: string }
  | { type: 'hush' }
  | { type: 'clock'; now: number }

export type StageDeps = {
  store: Kv
  now: () => number
  /** The Recall bot in the call for this colleague, or null when it isn't in the call. */
  recallBot: (meetingId: string, botId: string) => Promise<string | null>
  /** Signed address of the Stage page for this colleague in this call. */
  stageUrl: (meetingId: string, botId: string) => Promise<string>
  share: ((recallBotId: string, url: string) => Promise<void>) | null
  unshare: ((recallBotId: string) => Promise<void>) | null
  /** To every open Stage page of this colleague in this call. */
  send: (meetingId: string, botId: string, frame: StageFrame) => void
  /** The owner's desktop hears what the Stage is doing. */
  changed: (meetingId: string, botId: string, state: StageState) => void
  log: (message: string, detail?: unknown) => void
}

const key = (meetingId: string, botId: string) => `stage:${meetingId}:${botId}`

function label(scene: StageScene, index: number): string {
  if ('title' in scene && scene.title) {
    return scene.title
  }
  if ('path' in scene && scene.path) {
    return scene.path.split('/').pop() || scene.path
  }
  return `Part ${index + 1}`
}

export function stageFrame(state: StageState): StageFrame {
  return {
    type: 'stage',
    scenes: state.scenes.map((scene, index) => ({
      html: renderScene(scene),
      label: label(scene, index),
      kind: scene.kind
    })),
    index: state.index,
    paused: !!state.paused
  }
}

export class Stage {
  constructor(private readonly deps: StageDeps) {}

  async state(meetingId: string, botId: string): Promise<StageState | undefined> {
    return this.deps.store.get<StageState>(key(meetingId, botId))
  }

  private async save(meetingId: string, botId: string, state: StageState): Promise<StageState> {
    state.updatedAt = this.deps.now()
    await this.deps.store.put(key(meetingId, botId), state)
    this.deps.changed(meetingId, botId, state)
    return state
  }

  /**
   * Puts scenes up and starts sharing if it isn't yet. `mode` 'replace' swaps the whole Stage,
   * 'append' adds after what is there and moves to the first new scene.
   */
  async show(
    meetingId: string,
    botId: string,
    rawScenes: unknown,
    mode: 'replace' | 'append' = 'replace',
    index?: number
  ): Promise<StageState | { error: string }> {
    const scenes = parseScenes(rawScenes)
    const current = await this.state(meetingId, botId)
    if (scenes.length === 0 && !current?.scenes.length) {
      return { error: 'nothing_to_show' }
    }
    const all =
      mode === 'append' && current ? [...current.scenes, ...scenes].slice(-40) : scenes.length ? scenes : current!.scenes
    const first =
      index ?? (mode === 'append' && current ? Math.max(0, all.length - scenes.length) : 0)
    const state: StageState = {
      scenes: all,
      index: Math.max(0, Math.min(all.length - 1, first)),
      sharing: current?.sharing === 'on' ? 'on' : 'off',
      updatedAt: 0
    }
    await this.save(meetingId, botId, state)
    this.deps.send(meetingId, botId, stageFrame(state))
    return this.startSharing(meetingId, botId, state)
  }

  private async startSharing(
    meetingId: string,
    botId: string,
    state: StageState
  ): Promise<StageState | { error: string }> {
    if (state.sharing === 'on') {
      return state
    }
    const recallBotId = await this.deps.recallBot(meetingId, botId)
    if (!recallBotId || !this.deps.share) {
      // Not in a call (a preview, or before it joins): the Stage is ready for when it is.
      return state
    }
    await this.save(meetingId, botId, { ...state, sharing: 'starting' })
    try {
      await this.deps.share(recallBotId, await this.deps.stageUrl(meetingId, botId))
      return this.save(meetingId, botId, { ...state, sharing: 'on', problem: undefined })
    } catch (error) {
      this.deps.log('share failed', error instanceof Error ? error.message : error)
      return this.save(meetingId, botId, {
        ...state,
        sharing: 'failed',
        problem:
          'The call did not let me share my screen. The host may need to allow participants to share.'
      })
    }
  }

  async stop(meetingId: string, botId: string): Promise<StageState | undefined> {
    const state = await this.state(meetingId, botId)
    if (!state) {
      return undefined
    }
    const recallBotId = await this.deps.recallBot(meetingId, botId)
    if (recallBotId && this.deps.unshare && state.sharing !== 'off') {
      try {
        await this.deps.unshare(recallBotId)
      } catch (error) {
        this.deps.log('unshare failed', error instanceof Error ? error.message : error)
      }
    }
    return this.save(meetingId, botId, { ...state, sharing: 'off', problem: undefined })
  }

  async go(meetingId: string, botId: string, index: number): Promise<StageState | undefined> {
    const state = await this.state(meetingId, botId)
    if (!state?.scenes.length) {
      return undefined
    }
    const next = Math.max(0, Math.min(state.scenes.length - 1, index))
    if (next !== state.index) {
      state.index = next
      await this.save(meetingId, botId, state)
      this.deps.send(meetingId, botId, { type: 'scene', index: next })
    }
    return state
  }

  async pause(meetingId: string, botId: string, paused: boolean): Promise<void> {
    const state = await this.state(meetingId, botId)
    if (state) {
      await this.save(meetingId, botId, { ...state, paused })
      this.deps.send(meetingId, botId, { type: 'pause', paused })
    }
  }

  /** A pointer cue from what the colleague says, fired as its words are heard. */
  async cue(meetingId: string, botId: string, cue: StageCue, at: number): Promise<void> {
    const state = await this.state(meetingId, botId)
    if (!state?.scenes.length) {
      return
    }
    if (cue.action === 'next' || cue.action === 'back' || cue.action === 'scene') {
      const index =
        cue.action === 'scene' ? cue.index : state.index + (cue.action === 'next' ? 1 : -1)
      const next = Math.max(0, Math.min(state.scenes.length - 1, index))
      if (next !== state.index) {
        await this.save(meetingId, botId, { ...state, index: next })
      }
    }
    this.deps.send(meetingId, botId, { type: 'cue', cue, at })
  }

  caption(meetingId: string, botId: string, text: string, at: number, ms: number): void {
    this.deps.send(meetingId, botId, { type: 'caption', text, at, ms })
  }

  /** What the colleague is told about its Stage before it answers. */
  async describe(meetingId: string, botId: string): Promise<string | null> {
    const state = await this.state(meetingId, botId)
    if (!state?.scenes.length) {
      return null
    }
    const scene = state.scenes[state.index]!
    const others = state.scenes
      .map((entry, index) => `${index + 1}. ${label(entry, index)}${index === state.index ? ' (on screen)' : ''}`)
      .join('\n')
    return [
      `You are ${state.sharing === 'on' ? 'sharing your screen' : 'not sharing your screen yet'}${state.paused ? ' (paused)' : ''}.`,
      `Scenes:\n${others}`,
      `On screen now:\n${describeScene(scene, state.index, state.scenes.length)}`
    ].join('\n\n')
  }

  async clear(meetingId: string, botId: string): Promise<void> {
    await this.deps.store.delete(key(meetingId, botId))
  }
}
