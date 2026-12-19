// The Durable Object behind one account: runs MeetingsAccount on its storage, keeps the desktop's
// live sockets and every tile's socket, stores colleague pictures and wakes itself on an alarm to
// book bots and write notes.
import { DurableObject } from 'cloudflare:workers'
import { MeetingsAccount, type InviteOutcome } from './account'
import type { Env, ServiceConfig } from './env'
import { readInviteMail } from './invite-mail'
import type { Kv } from './kv'
import { claudeFollowUpWriter, claudeNoticeWriter, type FollowUpDraft } from './follow-ups'
import { claudeNotesWriter } from './notes'
import { eventToAccept, rsvpMail } from './rsvp'
import { PRODUCT_NAME } from './product-name'
import { RecallClient } from './recall'
import { signToken } from './tokens'
import { Stage, stageFrame, type StageFrame, type StageState } from './stage'
import type { StageHooks } from './voice'
import type { RecallTranscriptEvent } from './transcript'
import type { AccountSettings, ColleagueProfile, LiveEvent, Meeting, MeetingDetail } from './types'
import { VoiceDirector } from './voice'
import { DesktopLookups, desktopMessage, type DesktopSocketAttachment } from './desktop-lookups'
import { claudeReplyWriter, elevenLabsSpeaker } from './voice-speech'
import type { AccountInput, ColleagueInput, JoinInput } from './validate'

export type AccountContext = { account: string; config: ServiceConfig }

type TileAttachment = { kind: 'tile'; meetingId: string; botId: string }
type StageAttachment = { kind: 'stage'; meetingId: string; botId: string }
type DesktopAttachment = DesktopSocketAttachment

export type Answer<T> = { ok: true; value: T } | { ok: false; status: number; error: string }

const MAX_AVATAR_BYTES = 1024 * 1024
const KEEPALIVE = 'ping'
const KEEPALIVE_ACK = 'pong'

/** A meeting as the desktop lists it. */
export type MeetingSummary = Omit<Meeting, 'notes'> & { hasNotes: boolean }

function summary(meeting: Meeting): MeetingSummary {
  const { notes, ...rest } = meeting
  return { ...rest, hasNotes: !!notes }
}

export class AccountObject extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(KEEPALIVE, KEEPALIVE_ACK))
  }

  private voiceDirector: VoiceDirector | null = null

  private readonly lookups = new DesktopLookups(
    () =>
      this.ctx.getWebSockets('desktop').map((socket) => ({
        attachment: socket.deserializeAttachment() as DesktopAttachment | null,
        send: (frame: string) => socket.send(frame)
      })),
    () => crypto.randomUUID()
  )

  /** Kept for the object's life: it holds who is mid-sentence and who is waiting for an answer. */
  private get voice(): VoiceDirector {
    this.voiceDirector ??= new VoiceDirector({
      now: () => Date.now(),
      productName: PRODUCT_NAME,
      reply: this.env.ANTHROPIC_API_KEY
        ? claudeReplyWriter(this.env.ANTHROPIC_API_KEY, this.env.REPLY_MODEL || undefined)
        : null,
      speak: this.env.ELEVENLABS_API_KEY
        ? elevenLabsSpeaker(this.env.ELEVENLABS_API_KEY, this.env.VOICE_MODEL || undefined)
        : null,
      meeting: (id) => this.kv.get<Meeting>(`meeting:${id}`),
      colleague: (botId) => this.kv.get<ColleagueProfile>(`colleague:${botId}`),
      settings: () => this.kv.get<AccountSettings>('settings'),
      transcript: async (meetingId) => (await this.core())?.transcript(meetingId) ?? [],
      addSpokenLine: async (meetingId, botId, name, text) =>
        (await this.core())?.addSpokenLine(meetingId, botId, name, text),
      leave: async (meetingId, botId) => {
        await (await this.core())?.leave(meetingId, botId)
        await this.nudge()
      },
      send: (meetingId, event) => this.broadcast(meetingId, event),
      desktop: (botId) => this.lookups.lookupFor(botId),
      keepAlive: (work) => this.ctx.waitUntil(work),
      store: this.kv,
      stage: this.stageHooks,
      log: (message, detail) =>
        (message === 'timing' ? console.log : console.error)(
          `[meetings] voice ${message}`,
          detail ?? ''
        )
    })
    return this.voiceDirector
  }

  private stageRoom: Stage | null = null

  /** Each colleague's Stage: the screen it shares in a call. */
  private get stage(): Stage {
    this.stageRoom ??= new Stage({
      store: this.kv,
      now: () => Date.now(),
      recallBot: async (meetingId, botId) => {
        const meeting = await this.kv.get<Meeting>(`meeting:${meetingId}`)
        const attendance = meeting?.colleagues.find((entry) => entry.botId === botId)
        return attendance?.state === 'in_call' && attendance.recallBotId
          ? attendance.recallBotId
          : null
      },
      stageUrl: async (meetingId, botId) => {
        const context = await this.ctx.storage.get<AccountContext>('context')
        return stageUrlFor(
          context?.config.publicUrl ?? '',
          this.env.TILE_SECRET ?? '',
          context?.account ?? '',
          meetingId,
          botId
        )
      },
      share: this.recallClient
        ? (recallBotId, url) => this.recallClient!.shareScreen(recallBotId, url)
        : null,
      unshare: this.recallClient ? (recallBotId) => this.recallClient!.stopScreen(recallBotId) : null,
      send: (meetingId, botId, frame) => this.sendStage(meetingId, botId, frame),
      changed: (meetingId, botId, state) => {
        const frame = JSON.stringify({ meetingId, type: 'stage', botId, stage: stageSummary(state) })
        for (const socket of this.ctx.getWebSockets('desktop')) {
          try {
            socket.send(frame)
          } catch {
            // The desktop reconnects and reloads.
          }
        }
      },
      log: (message, detail) => console.error(`[meetings] stage ${message}`, detail ?? '')
    })
    return this.stageRoom
  }

  private get recallClient(): RecallClient | null {
    return this.env.RECALL_API_KEY
      ? new RecallClient({
          apiKey: this.env.RECALL_API_KEY,
          region: this.env.RECALL_REGION || 'us-west-2'
        })
      : null
  }

  private get stageHooks(): StageHooks {
    return {
      describe: (meetingId, botId) => this.stage.describe(meetingId, botId),
      show: async (meetingId, botId, scenes, mode) => {
        const result = await this.stage.show(meetingId, botId, scenes, mode)
        if ('error' in result) {
          return 'Nothing was shown: every scene was empty or not valid.'
        }
        if (result.problem) {
          return result.problem
        }
        return (await this.stage.describe(meetingId, botId)) ?? 'Shown.'
      },
      stop: async (meetingId, botId) => {
        await this.stage.stop(meetingId, botId)
      },
      cue: (meetingId, botId, cue, at) => {
        this.ctx.waitUntil(this.stage.cue(meetingId, botId, cue, at))
      },
      caption: (meetingId, botId, text, at, ms) => this.stage.caption(meetingId, botId, text, at, ms)
    }
  }

  private sendStage(meetingId: string, botId: string, frame: StageFrame): void {
    const text = JSON.stringify(frame)
    for (const socket of this.ctx.getWebSockets(`s:${meetingId}:${botId}`)) {
      try {
        socket.send(text)
      } catch {
        // The Stage page reconnects by itself.
      }
    }
  }

  private get kv(): Kv {
    return this.ctx.storage as unknown as Kv
  }

  private get directory() {
    return this.env.DIRECTORY.get(this.env.DIRECTORY.idFromName('global'))
  }

  /** The account and service settings, kept so the alarm (which has no request) can use them. */
  private async remember(context: AccountContext): Promise<void> {
    const known = await this.ctx.storage.get<AccountContext>('context')
    if (known?.account !== context.account || known.config.publicUrl !== context.config.publicUrl) {
      await this.ctx.storage.put('context', context)
    }
  }

  private async core(context?: AccountContext): Promise<MeetingsAccount | null> {
    if (context) {
      await this.remember(context)
    }
    const known = context ?? (await this.ctx.storage.get<AccountContext>('context'))
    if (!known) {
      return null
    }
    const { account, config } = known
    const secret = this.env.TILE_SECRET
    const recall =
      this.env.RECALL_API_KEY && secret
        ? new RecallClient({
            apiKey: this.env.RECALL_API_KEY,
            region: this.env.RECALL_REGION || 'us-west-2'
          })
        : null
    return new MeetingsAccount(this.kv, {
      account,
      productName: `${PRODUCT_NAME}`,
      now: () => Date.now(),
      randomId: () => crypto.randomUUID(),
      recall,
      tileUrl: async (meetingId, botId, expiresAt) =>
        `${config.publicUrl}/tile/${await signToken(secret ?? '', { a: account, m: meetingId, b: botId, e: expiresAt })}`,
      realtimeUrl: async (meetingId) =>
        `${config.publicUrl}/v1/recall/realtime/${await signToken(secret ?? '', {
          a: account,
          m: meetingId,
          k: 'rt',
          e: Date.now() + 8 * 24 * 3600_000
        })}`,
      notes: this.env.ANTHROPIC_API_KEY
        ? claudeNotesWriter(this.env.ANTHROPIC_API_KEY, this.env.NOTES_MODEL || undefined)
        : null,
      broadcast: (meetingId, event) => this.broadcast(meetingId, event),
      notice: this.env.ANTHROPIC_API_KEY
        ? claudeNoticeWriter(this.env.ANTHROPIC_API_KEY, this.env.NOTES_MODEL || undefined)
        : null,
      followUp: this.env.ANTHROPIC_API_KEY
        ? claudeFollowUpWriter(this.env.ANTHROPIC_API_KEY, this.env.NOTES_MODEL || undefined)
        : null,
      background: (work) => this.ctx.waitUntil(work),
      voice: {
        heard: (meetingId, speaker, text) => this.voice.heard(meetingId, speaker, text),
        partial: (meetingId, speaker, text) => this.voice.partial(meetingId, speaker, text),
        joined: (meetingId, botId) => this.voice.joined(meetingId, botId)
      }
    })
  }

  private async must(context: AccountContext): Promise<MeetingsAccount> {
    const core = await this.core(context)
    if (!core) {
      throw new Error('no_context')
    }
    return core
  }

  /** Runs the schedule soon; the alarm then sets itself for whatever comes next. */
  private async nudge(delayMs = 2_000): Promise<void> {
    const at = Date.now() + delayMs
    const current = await this.ctx.storage.getAlarm()
    if (current === null || current > at) {
      await this.ctx.storage.setAlarm(at)
    }
  }

  override async alarm(): Promise<void> {
    const core = await this.core()
    if (!core) {
      return
    }
    const next = await core.tick()
    await this.ctx.storage.setAlarm(Math.max(next, Date.now() + 30_000))
  }

  // ---- live sockets ------------------------------------------------------------------------

  private broadcast(meetingId: string, event: LiveEvent): void {
    const frame = event.type === 'say' ? null : JSON.stringify({ meetingId, ...event })
    if (frame) {
      for (const socket of this.ctx.getWebSockets('desktop')) {
        try {
          socket.send(frame)
        } catch {
          // Closing as we send; the desktop reconnects and reloads.
        }
      }
    }
    if (event.type === 'voice' || event.type === 'hush') {
      this.sendStage(
        meetingId,
        event.botId,
        event.type === 'voice' ? { type: 'voice', state: event.state } : { type: 'hush' }
      )
    }
    for (const socket of this.ctx.getWebSockets(`m:${meetingId}`)) {
      const attachment = socket.deserializeAttachment() as TileAttachment | null
      const tileFrame = attachment && tileEvent(event, attachment.botId)
      if (!tileFrame) {
        continue
      }
      try {
        socket.send(JSON.stringify(tileFrame))
      } catch {
        // The tile reconnects by itself.
      }
    }
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('upgrade') !== 'websocket') {
      return new Response(null, { status: 426 })
    }
    const kind = request.headers.get('x-meetings-socket')
    const pair = new WebSocketPair()
    const [client, server] = [pair[0], pair[1]]
    if (kind === 'stage') {
      const meetingId = request.headers.get('x-meetings-meeting') ?? ''
      const botId = request.headers.get('x-meetings-bot') ?? ''
      this.ctx.acceptWebSocket(server, ['stage', `s:${meetingId}:${botId}`])
      server.serializeAttachment({ kind: 'stage', meetingId, botId } satisfies StageAttachment)
      server.send(JSON.stringify({ type: 'clock', now: Date.now() } satisfies StageFrame))
      const state = await this.stage.state(meetingId, botId)
      if (state?.scenes.length) {
        server.send(JSON.stringify(stageFrame(state)))
      }
    } else if (kind === 'tile') {
      const meetingId = request.headers.get('x-meetings-meeting') ?? ''
      const botId = request.headers.get('x-meetings-bot') ?? ''
      this.ctx.acceptWebSocket(server, ['tile', `m:${meetingId}`])
      server.serializeAttachment({ kind: 'tile', meetingId, botId } satisfies TileAttachment)
      const meeting = await this.kv.get<Meeting>(`meeting:${meetingId}`)
      const state = meeting?.colleagues.find((entry) => entry.botId === botId)?.state
      if (state) {
        server.send(JSON.stringify({ type: 'meeting', meeting: { state } }))
      }
    } else {
      this.ctx.acceptWebSocket(server, ['desktop'])
      server.serializeAttachment({ kind: 'desktop' } satisfies DesktopAttachment)
    }
    return new Response(null, { status: 101, webSocket: client })
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    // Keepalives are answered without waking the object; tiles only listen.
    const attachment = socket.deserializeAttachment() as DesktopAttachment | TileAttachment | null
    if (attachment?.kind !== 'desktop') {
      return
    }
    const message = desktopMessage(raw)
    if (message?.type === 'hello') {
      socket.serializeAttachment({
        kind: 'desktop',
        bots: message.bots,
        at: Date.now()
      } satisfies DesktopAttachment)
    } else if (message?.type === 'lookup-answer') {
      this.lookups.answered(message.id, message.ok, message.text)
    }
  }

  override async webSocketClose(socket: WebSocket, code: number): Promise<void> {
    try {
      socket.close(code === 1005 ? 1000 : code, 'bye')
    } catch {
      // Already closed.
    }
  }

  // ---- the desktop -------------------------------------------------------------------------

  async saveAccount(context: AccountContext, input: AccountInput): Promise<AccountSettings> {
    const core = await this.must(context)
    const handle = await this.directory.claimHandle(context.account, input.handle)
    const previous = await core.settings()
    const settings: AccountSettings = {
      handle,
      ownerName: input.ownerName,
      ownerEmails: input.ownerEmails,
      timeZone: input.timeZone,
      ...(previous?.ownerCallNames?.length ? { ownerCallNames: previous.ownerCallNames } : {})
    }
    await core.saveSettings(settings)
    return settings
  }

  async account(context: AccountContext): Promise<AccountSettings | null> {
    return (await (await this.must(context)).settings()) ?? null
  }

  async saveColleague(
    context: AccountContext,
    botId: string,
    input: ColleagueInput
  ): Promise<Answer<ColleagueProfile>> {
    const core = await this.must(context)
    const settings = await core.settings()
    if (!settings) {
      return { ok: false, status: 409, error: 'account_not_set_up' }
    }
    const previous = await core.colleague(botId)
    const address = await this.directory.claimAddress(
      context.account,
      botId,
      input.name,
      context.config.mailDomain
    )
    const profile: ColleagueProfile = {
      botId,
      name: input.name,
      role: input.role,
      address,
      soul: input.soul,
      ...(input.color ? { color: input.color } : {}),
      ...(previous?.avatarRev ? { avatarRev: previous.avatarRev } : {}),
      ...(input.joinMessage ? { joinMessage: input.joinMessage } : {}),
      language: input.language,
      invitePolicy: input.invitePolicy,
      ...(input.voiceId ? { voiceId: input.voiceId } : {}),
      ...(input.speaking ? { speaking: input.speaking } : {}),
      ...(input.answers ? { answers: input.answers } : {}),
      updatedAt: Date.now()
    }
    await core.saveColleague(profile)
    return { ok: true, value: profile }
  }

  async colleagues(context: AccountContext): Promise<ColleagueProfile[]> {
    return (await this.must(context)).colleagues()
  }

  async removeColleague(context: AccountContext, botId: string): Promise<void> {
    const core = await this.must(context)
    await core.removeColleague(botId)
    await this.ctx.storage.delete(`avatar:${botId}`)
    await this.directory.release(context.account, botId)
  }

  async saveAvatar(
    context: AccountContext,
    botId: string,
    png: ArrayBuffer
  ): Promise<Answer<ColleagueProfile>> {
    const core = await this.must(context)
    const profile = await core.colleague(botId)
    if (!profile) {
      return { ok: false, status: 404, error: 'unknown_colleague' }
    }
    if (png.byteLength === 0 || png.byteLength > MAX_AVATAR_BYTES || !isPng(new Uint8Array(png))) {
      return { ok: false, status: 400, error: 'png_up_to_1mb' }
    }
    await this.ctx.storage.put(`avatar:${botId}`, png)
    const updated = { ...profile, avatarRev: (profile.avatarRev ?? 0) + 1, updatedAt: Date.now() }
    await core.saveColleague(updated)
    return { ok: true, value: updated }
  }

  async meetings(context: AccountContext): Promise<MeetingSummary[]> {
    const all = await (await this.must(context)).meetings()
    return all.sort((a, b) => b.start - a.start).map(summary)
  }

  async meeting(context: AccountContext, id: string): Promise<MeetingDetail | null> {
    return (await (await this.must(context)).detail(id)) ?? null
  }

  async join(context: AccountContext, input: JoinInput): Promise<Answer<Meeting>> {
    const core = await this.must(context)
    if (!(await core.settings())) {
      return { ok: false, status: 409, error: 'account_not_set_up' }
    }
    try {
      const meeting = await core.join(input)
      await this.nudge(60_000)
      return { ok: true, value: meeting }
    } catch (error) {
      if (error instanceof Error && error.message === 'no_colleagues') {
        return { ok: false, status: 400, error: 'no_colleagues' }
      }
      throw error
    }
  }

  async leave(context: AccountContext, id: string, botId?: string): Promise<Meeting | null> {
    const meeting = await (await this.must(context)).leave(id, botId)
    await this.nudge()
    return meeting ?? null
  }

  async claimOwner(
    context: AccountContext,
    id: string,
    speaker: string,
    mine: boolean
  ): Promise<Meeting | null> {
    return (await (await this.must(context)).claimOwner(id, speaker, mine)) ?? null
  }

  async approve(context: AccountContext, id: string): Promise<Meeting | null> {
    const meeting = await (await this.must(context)).approve(id)
    await this.nudge(60_000)
    return meeting ?? null
  }

  async decline(context: AccountContext, id: string): Promise<Meeting | null> {
    return (await (await this.must(context)).decline(id)) ?? null
  }

  async removeAll(context: AccountContext): Promise<number> {
    return (await this.must(context)).removeAll()
  }

  async followUp(
    context: AccountContext,
    id: string,
    fresh: boolean,
    when: string
  ): Promise<Answer<FollowUpDraft>> {
    try {
      return await (await this.must(context)).followUpDraft(id, fresh, when)
    } catch (error) {
      console.error('[meetings] follow-up failed', error instanceof Error ? error.message : error)
      return { ok: false, status: 502, error: 'draft_failed' }
    }
  }

  async remove(context: AccountContext, id: string): Promise<boolean> {
    return (await this.must(context)).remove(id)
  }

  // ---- the Stage -----------------------------------------------------------------------------

  async stageShow(
    context: AccountContext,
    meetingId: string,
    botId: string,
    scenes: unknown,
    mode: 'replace' | 'append',
    index?: number
  ): Promise<Answer<StageView>> {
    if (!(await this.ownsStage(context, meetingId, botId))) {
      return { ok: false, status: 404, error: 'not_found' }
    }
    const result = await this.stage.show(meetingId, botId, scenes, mode, index)
    return 'error' in result
      ? { ok: false, status: 400, error: result.error }
      : { ok: true, value: await this.stageView(context, meetingId, botId, result) }
  }

  async stageControl(
    context: AccountContext,
    meetingId: string,
    botId: string,
    action: { kind: 'go'; index: number } | { kind: 'stop' } | { kind: 'pause'; paused: boolean } | { kind: 'share' }
  ): Promise<Answer<StageView>> {
    if (!(await this.ownsStage(context, meetingId, botId))) {
      return { ok: false, status: 404, error: 'not_found' }
    }
    let state: StageState | { error: string } | undefined
    if (action.kind === 'go') state = await this.stage.go(meetingId, botId, action.index)
    else if (action.kind === 'stop') state = await this.stage.stop(meetingId, botId)
    else if (action.kind === 'share') state = await this.stage.show(meetingId, botId, [], 'append')
    else {
      await this.stage.pause(meetingId, botId, action.paused)
      state = await this.stage.state(meetingId, botId)
    }
    if (!state || 'error' in state) {
      return { ok: false, status: 409, error: 'stage_empty' }
    }
    return { ok: true, value: await this.stageView(context, meetingId, botId, state) }
  }

  async stageGet(
    context: AccountContext,
    meetingId: string,
    botId: string
  ): Promise<Answer<StageView>> {
    if (!(await this.ownsStage(context, meetingId, botId))) {
      return { ok: false, status: 404, error: 'not_found' }
    }
    const state = (await this.stage.state(meetingId, botId)) ?? {
      scenes: [],
      index: 0,
      sharing: 'off' as const,
      updatedAt: 0
    }
    return { ok: true, value: await this.stageView(context, meetingId, botId, state) }
  }

  /** A Stage belongs to a colleague of this account in one of its meetings, or to a preview. */
  private async ownsStage(context: AccountContext, meetingId: string, botId: string): Promise<boolean> {
    await this.remember(context)
    if (!(await this.kv.get<ColleagueProfile>(`colleague:${botId}`))) {
      return false
    }
    if (isPreviewMeeting(meetingId)) {
      return true
    }
    const meeting = await this.kv.get<Meeting>(`meeting:${meetingId}`)
    return !!meeting?.colleagues.some((entry) => entry.botId === botId)
  }

  private async stageView(
    context: AccountContext,
    meetingId: string,
    botId: string,
    state: StageState
  ): Promise<StageView> {
    return {
      ...stageSummary(state),
      previewUrl: await stageUrlFor(
        context.config.publicUrl,
        this.env.TILE_SECRET ?? '',
        context.account,
        meetingId,
        botId
      )
    }
  }

  /** What a Stage page needs: the colleague's name, color and picture. */
  async stagePage(
    meetingId: string,
    botId: string
  ): Promise<{ profile: ColleagueProfile; hasAvatar: boolean } | null> {
    if (!isPreviewMeeting(meetingId)) {
      return this.tile(meetingId, botId)
    }
    const profile = await this.kv.get<ColleagueProfile>(`colleague:${botId}`)
    return profile
      ? { profile, hasAvatar: (await this.ctx.storage.get(`avatar:${botId}`)) !== undefined }
      : null
  }

  // ---- the outside world -------------------------------------------------------------------

  /** An email to one of this account's colleague addresses. */
  async inviteMail(
    context: AccountContext,
    botId: string,
    raw: ArrayBuffer,
    verified: boolean
  ): Promise<{ outcome: InviteOutcome; rsvp: { from: string; raw: string } | null }> {
    const core = await this.must(context)
    const zone = (await core.settings())?.timeZone ?? 'UTC'
    const mail = await readInviteMail(raw, zone)
    const outcome = await core.invite(botId, mail, verified)
    if (outcome.kind !== 'ignored') {
      await this.nudge()
    }
    const colleague = await core.colleague(botId)
    const accept =
      verified &&
      (outcome.kind === 'scheduled' || outcome.kind === 'updated') &&
      mail.messageId &&
      mail.calendar &&
      colleague
        ? eventToAccept(mail.calendar.events, mail.calendar.method, mail.from, colleague.address)
        : null
    const rsvp =
      accept && colleague && mail.messageId
        ? {
            from: colleague.address,
            raw: rsvpMail({
              event: accept,
              attendee: { email: colleague.address, name: colleague.name },
              inReplyTo: mail.messageId.startsWith('<') ? mail.messageId : `<${mail.messageId}>`,
              now: Date.now(),
              mailDomain: context.config.mailDomain,
              randomId: () => crypto.randomUUID()
            })
          }
        : null
    return { outcome, rsvp }
  }

  async botStatus(input: {
    meetingId: string
    recallBotId: string
    code: string
    subCode?: string | null
  }): Promise<void> {
    const core = await this.core()
    if (!core) {
      return
    }
    await core.botStatus(input)
    await this.nudge(5_000)
  }

  async realtime(meetingId: string, event: RecallTranscriptEvent): Promise<void> {
    await (await this.core())?.realtime(meetingId, event)
  }

  /** What a tile shows: the colleague's name, role, color and whether it has a picture. */
  async tile(
    meetingId: string,
    botId: string
  ): Promise<{ profile: ColleagueProfile; hasAvatar: boolean } | null> {
    const meeting = await this.kv.get<Meeting>(`meeting:${meetingId}`)
    if (!meeting?.colleagues.some((entry) => entry.botId === botId)) {
      return null
    }
    const profile = await this.kv.get<ColleagueProfile>(`colleague:${botId}`)
    if (!profile) {
      return null
    }
    return { profile, hasAvatar: (await this.ctx.storage.get(`avatar:${botId}`)) !== undefined }
  }

  async avatar(botId: string): Promise<ArrayBuffer | null> {
    return (await this.ctx.storage.get<ArrayBuffer>(`avatar:${botId}`)) ?? null
  }
}

/** A Stage made ahead of a call, to rehearse and preview: never shared into one. */
export function isPreviewMeeting(meetingId: string): boolean {
  return meetingId.startsWith('preview-')
}

export type StageView = ReturnType<typeof stageSummary> & { previewUrl: string }

/** What the desktop is told about a Stage: never the rendered pages, only what it shows. */
export function stageSummary(state: StageState) {
  return {
    scenes: state.scenes,
    index: state.index,
    sharing: state.sharing,
    ...(state.problem ? { problem: state.problem } : {}),
    paused: !!state.paused
  }
}

const STAGE_TOKEN_MS = 12 * 3600_000

async function stageUrlFor(
  publicUrl: string,
  secret: string,
  account: string,
  meetingId: string,
  botId: string
): Promise<string> {
  const token = await signToken(secret, {
    a: account,
    m: meetingId,
    b: botId,
    k: 'stage',
    e: Date.now() + STAGE_TOKEN_MS
  })
  return `${publicUrl}/stage/${token}`
}

/** The little a tile needs: never words, emails or notes, only that people are talking. */
export function tileEvent(event: LiveEvent, botId: string): Record<string, unknown> | null {
  switch (event.type) {
    case 'meeting': {
      const state = event.meeting.colleagues.find((entry) => entry.botId === botId)?.state
      return state ? { type: 'meeting', meeting: { state } } : null
    }
    case 'speaking':
      return { type: 'speaking', speaker: event.speaker, speaking: event.speaking }
    case 'partial':
    case 'line':
      return { type: 'partial' }
    case 'voice':
    case 'hush':
    case 'say':
      return event.botId === botId ? event : null
    default:
      return null
  }
}

function isPng(bytes: Uint8Array): boolean {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  return signature.every((byte, index) => bytes[index] === byte)
}
