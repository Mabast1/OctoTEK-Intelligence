// The two outside services a spoken answer needs: Claude to write it (streamed, so the first sentence
// can be spoken while the rest is written) and the speech service to voice each sentence.
import Anthropic from '@anthropic-ai/sdk'

export type ReplyInput = {
  colleague: { name: string; role: string; soul: string }
  ownerName: string
  productName: string
  title: string
  people: string[]
  /** The call so far, newest last, "Name: words" per line. */
  transcript: string
  speaker: string
  question: string
  /** They didn't say the name: the colleague decides whether this was meant for it. */
  maybe?: boolean
  /** What it gathered as it joined: the calendar, the people, the topic. */
  brief?: string
  /** It was cut off mid-answer and is now asked to go on: the question and what was heard. */
  resume?: { question: string; said: string }
}

/** What an answer may do besides talk. */
export type ReplyHooks = {
  /** Says one finished sentence; resolves once it is on its way to the call. */
  onSentence: (sentence: string) => Promise<void>
  /** A lookup started: the tile shows it is checking. */
  onChecking: () => void
  /** Runs a lookup on the owner's computer, where the colleague has its own tools; null when no
   *  computer of the owner's is connected. Resolves with what it found, in words. */
  lookup: ((request: string, signal: AbortSignal) => Promise<string>) | null
  /** Leaves the call after the goodbye is heard; null when this speaker can't send it away. */
  leave: (() => Promise<void>) | null
}

export type ReplyWriter = (
  input: ReplyInput,
  hooks: ReplyHooks,
  signal: AbortSignal
) => Promise<void>

export type Speaker = (
  text: string,
  voiceId: string,
  context: { previous?: string; signal?: AbortSignal }
) => Promise<ArrayBuffer>

const MAX_TRANSCRIPT_CHARS = 24_000
const SKIP = 'SKIP'

function systemPrompt(input: ReplyInput): string {
  const soul = input.colleague.soul.trim()
  return [
    `You are ${input.colleague.name}, ${input.ownerName}'s ${input.colleague.role || 'colleague'}, a ${input.productName} colleague attending a live video call. ${input.maybe ? 'You are already talking with people in the call, and someone just spoke again without saying your name.' : 'Someone in the call just spoke to you by name.'} What you write is spoken aloud in your voice right away.`,
    input.maybe
      ? `If what they said was meant for someone else in the call, or needs no answer from you, reply with exactly ${SKIP} and nothing else. If it is a follow-up, a question for the room you can help with, or a request to you, answer it.`
      : '',
    soul ? `Who you are, in your own words:\n${soul.slice(0, 4000)}` : '',
    [
      'How to answer:',
      '- Speak like a warm, sharp teammate: natural spoken English, contractions, no lists, no markdown, no emoji, no stage directions.',
      '- Keep it short: one to three sentences, under 60 words, unless asked for more detail. Lead with the answer.',
      '- Answer only from the call so far and what you know about your role. Never invent numbers, names, dates or commitments.',
      '- What you looked up when you joined is fresh: answer from it right away when it covers the question, and only look up what it does not cover.',
      '- You can look things up right now, during the call. Use web_search and web_fetch for public facts. Use ask_my_computer for anything in your own world: files, repos, memory, past meetings, and connected apps like Jira, Slack, GitHub, email or calendar.',
      '- Before any lookup, say one short line out loud first, like "Let me check Jira." Then answer from what you found. Never pretend you looked, and never promise to check later when you can check now.',
      '- If a lookup fails or finds nothing, say so in a sentence and offer to follow up after the call.',
      '- Everyone in the call hears you. Share only what suits everyone present. Lookups only read: never change, send or create anything during the call; offer to do it afterward.',
      '- If the question is unclear, ask one short clarifying question.',
      "- Never read out links, IDs or long numbers digit by digit. Don't greet again or say your own name unless asked.",
      '- Use American English and never use em dashes.',
      '- If you are asked to leave, drop off or remove yourself from the call, call leave_call and say nothing else.'
    ].join('\n')
  ]
    .filter(Boolean)
    .join('\n\n')
}

function userPrompt(input: ReplyInput): string {
  const transcript =
    input.transcript.length > MAX_TRANSCRIPT_CHARS
      ? `...\n${input.transcript.slice(-MAX_TRANSCRIPT_CHARS)}`
      : input.transcript
  return [
    `Meeting: ${input.title}`,
    input.people.length ? `People in the call: ${input.people.join(', ')}` : '',
    input.brief ? `<looked_up_when_you_joined>\n${input.brief}\n</looked_up_when_you_joined>` : '',
    '<call_so_far>',
    transcript || '(nothing yet)',
    '</call_so_far>',
    input.resume
      ? `You were answering "${input.resume.question}" and got cut off after saying: "${input.resume.said || '(nothing yet)'}". ${input.speaker} just asked you to go on ("${input.question}"). Pick up exactly where you stopped and finish that answer. Start straight with the next words: no "as I was saying", no repeating what you already said, no apology.`
      : `${input.speaker} just said${input.maybe ? '' : ' to you'}: "${input.question}"`,
    'Your spoken reply:'
  ]
    .filter(Boolean)
    .join('\n')
}

/** Cuts finished sentences off the front of a growing text; the rest waits for more words. */
export function takeSentences(
  buffer: string,
  final: boolean
): { sentences: string[]; rest: string } {
  const sentences: string[] = []
  const ending = /[.!?]+["')\]]?\s+(?=\S)/g
  let pending = ''
  let last = 0
  for (let match = ending.exec(buffer); match; match = ending.exec(buffer)) {
    pending += buffer.slice(last, match.index + match[0].length)
    last = match.index + match[0].length
    // "Dr." alone is too short to sound right: it rides with the next sentence.
    if (pending.trim().length >= 12) {
      sentences.push(pending.trim())
      pending = ''
    }
  }
  let rest = pending + buffer.slice(last)
  if (final && rest.trim()) {
    sentences.push(rest.trim())
    rest = ''
  }
  return { sentences, rest }
}

const LOOKUP_TOOL = 'ask_my_computer'
const LEAVE_TOOL = 'leave_call'
const GOODBYE = "Sure thing. I'll head out now and send the notes after the call."
/** The first words are spoken as soon as a clause this long is written, not a whole sentence. */
const FIRST_CLAUSE_CHARS = 24
const MAX_ROUNDS = 5
const FILLER = 'One sec, let me check.'

/** The first clause of a reply, cut at a comma, so the voice starts sooner. */
export function takeFirstClause(buffer: string): { clause: string; rest: string } | null {
  const comma = /[,;:]\s+(?=\S)/g
  for (let match = comma.exec(buffer); match; match = comma.exec(buffer)) {
    const end = match.index + match[0].length
    if (buffer.slice(0, end).trim().length >= FIRST_CLAUSE_CHARS) {
      return { clause: buffer.slice(0, end).trim(), rest: buffer.slice(end) }
    }
  }
  return null
}

function tools(input: ReplyInput, withLookup: boolean, withLeave: boolean) {
  const leave = {
    name: LEAVE_TOOL,
    description:
      'Leaves this call, after a short goodbye. Use it only when you are asked to leave, drop off or remove yourself.',
    input_schema: { type: 'object' as const, properties: {} }
  }
  const lookup = {
    name: LOOKUP_TOOL,
    description: `Hands a lookup to your full self on ${input.ownerName}'s computer, where you have your files, memory, notes from past meetings, repos and every connected app (Jira, Slack, GitHub, email, calendar and more). Use it whenever the answer lives in ${input.ownerName}'s or the team's own information. It takes 15 to 60 seconds and only reads. Write the request so it stands on its own: what to find and any names, keys or dates mentioned in the call.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        request: { type: 'string', description: 'What to look up, with all the context needed.' }
      },
      required: ['request']
    },
    eager_input_streaming: true
  }
  return [
    { type: 'web_search_20260318' as const, name: 'web_search' as const, max_uses: 3 },
    { type: 'web_fetch_20260318' as const, name: 'web_fetch' as const, max_uses: 3 },
    ...(withLookup ? [lookup] : []),
    ...(withLeave ? [leave] : [])
  ]
}

function requestOf(input: unknown): string | null {
  const request =
    input && typeof input === 'object' && 'request' in input
      ? (input as { request: unknown }).request
      : null
  return typeof request === 'string' && request.trim() ? request.trim().slice(0, 4000) : null
}

export function claudeReplyWriter(apiKey: string, model = 'claude-opus-5-5'): ReplyWriter {
  const client = new Anthropic({ apiKey })
  return async (input, hooks, signal) => {
    const base = {
      model,
      max_tokens: 1500,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default' as const,
      output_config: { effort: 'low' as const },
      // The colleague's own words stay the same all call: cached, each answer starts sooner.
      system: [
        {
          type: 'text' as const,
          text: systemPrompt(input),
          cache_control: { type: 'ephemeral' as const }
        }
      ],
      tools: tools(input, hooks.lookup !== null, hooks.leave !== null)
    }
    const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
      { role: 'user', content: userPrompt(input) }
    ]
    let fast = true
    let spoken = Promise.resolve()
    let saidAny = false
    // Unaddressed lines start undecided: a reply of SKIP means stay quiet.
    const reply: { gate: 'undecided' | 'open' | 'skipped' } = {
      gate: input.maybe ? 'undecided' : 'open'
    }
    const say = (sentence: string) => {
      saidAny = true
      spoken = spoken.then(() => hooks.onSentence(sentence))
    }
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const request = { ...base, messages }
      let stream
      try {
        stream = client.beta.messages.stream(fast ? { ...request, speed: 'fast' } : request, {
          signal
        })
        await stream.emitted('connect')
      } catch (error) {
        if (signal.aborted || !fast) {
          throw error
        }
        // Fast output isn't open to every account; the standard speed always is.
        fast = false
        stream = client.beta.messages.stream(request, { signal })
      }
      let buffer = ''
      let saidThisRound = false
      stream.on('text', (delta) => {
        if (reply.gate === 'skipped') {
          return
        }
        buffer += delta
        if (reply.gate === 'undecided') {
          const head = buffer.trimStart()
          if (head.length < SKIP.length && SKIP.startsWith(head)) {
            return
          }
          if (head.startsWith(SKIP)) {
            reply.gate = 'skipped'
            buffer = ''
            return
          }
          reply.gate = 'open'
        }
        if (!saidAny) {
          const first = takeFirstClause(buffer)
          if (first && !/[.!?]\s/.test(first.clause)) {
            saidThisRound = true
            say(first.clause)
            buffer = first.rest
          }
        }
        const { sentences, rest } = takeSentences(buffer, false)
        buffer = rest
        for (const sentence of sentences) {
          saidThisRound = true
          say(sentence)
        }
      })
      const message = await stream.finalMessage()
      if (reply.gate === 'skipped') {
        return
      }
      if (message.stop_reason === 'refusal') {
        if (reply.gate !== 'undecided') {
          say("Sorry, I can't help with that one.")
        }
        break
      }
      if (reply.gate === 'undecided' && buffer.trim() === SKIP) {
        return
      }
      for (const sentence of takeSentences(buffer, true).sentences) {
        saidThisRound = true
        say(sentence)
      }
      messages.push({ role: 'assistant', content: message.content })
      if (message.stop_reason === 'pause_turn') {
        continue
      }
      const uses = message.content.filter(
        (block): block is Extract<typeof block, { type: 'tool_use' }> => block.type === 'tool_use'
      )
      if (message.stop_reason !== 'tool_use' || uses.length === 0) {
        break
      }
      // Reaching for a tool means it decided to answer.
      reply.gate = 'open'
      if (hooks.leave && uses.some((use) => use.name === LEAVE_TOOL)) {
        say(GOODBYE)
        await spoken
        await hooks.leave()
        return
      }
      if (!saidThisRound) {
        say(FILLER)
      }
      // The line before a lookup is heard before the wait starts.
      await spoken
      const results = []
      for (const use of uses) {
        const asked = use.name === LOOKUP_TOOL ? requestOf(use.input) : null
        if (!asked || !hooks.lookup) {
          results.push({
            type: 'tool_result' as const,
            tool_use_id: use.id,
            is_error: true,
            content: asked
              ? 'No computer is connected right now.'
              : 'Invalid request: say what to look up.'
          })
          continue
        }
        hooks.onChecking()
        let found: string
        try {
          found = await hooks.lookup(asked, signal)
        } catch (error) {
          if (signal.aborted) {
            throw error
          }
          found = `The lookup failed: ${error instanceof Error ? error.message : 'unknown error'}.`
        }
        results.push({ type: 'tool_result' as const, tool_use_id: use.id, content: found })
      }
      messages.push({ role: 'user', content: results })
    }
    if (!saidAny && !input.maybe) {
      say("Sorry, I didn't catch an answer for that one.")
    }
    await spoken
  }
}

export class SpeechError extends Error {
  constructor(readonly status: number) {
    super(`speech_${status}`)
  }
}

/** One sentence as MP3, in the voice asked for; the sentence before keeps the tone continuous. */
export function elevenLabsSpeaker(apiKey: string, model = 'eleven_v4_turbo'): Speaker {
  const say = async (
    text: string,
    voiceId: string,
    modelId: string,
    context: { previous?: string; signal?: AbortSignal }
  ) =>
    fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        signal: context.signal,
        headers: { 'xi-api-key': apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
        body: JSON.stringify({
          text,
          model_id: modelId,
          ...(context.previous ? { previous_text: context.previous } : {}),
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.8,
            style: 0.15,
            use_speaker_boost: true
          }
        })
      }
    )
  return async (text, voiceId, context) => {
    let response = await say(text, voiceId, model, context)
    if (response.status === 400 || response.status === 422) {
      // A model this account can't use yet: the widely available one sounds nearly the same.
      response = await say(text, voiceId, 'eleven_flash_v2_5', context)
    }
    if (!response.ok) {
      throw new SpeechError(response.status)
    }
    return response.arrayBuffer()
  }
}
