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
}

export type ReplyWriter = (
  input: ReplyInput,
  onSentence: (sentence: string) => Promise<void>,
  signal: AbortSignal
) => Promise<void>

export type Speaker = (
  text: string,
  voiceId: string,
  context: { previous?: string; signal?: AbortSignal }
) => Promise<ArrayBuffer>

const MAX_TRANSCRIPT_CHARS = 24_000

function systemPrompt(input: ReplyInput): string {
  const soul = input.colleague.soul.trim()
  return [
    `You are ${input.colleague.name}, ${input.ownerName}'s ${input.colleague.role || 'colleague'}, a ${input.productName} colleague attending a live video call. Someone in the call just spoke to you by name, and what you write is spoken aloud in your voice right away.`,
    soul ? `Who you are, in your own words:\n${soul.slice(0, 4000)}` : '',
    [
      'How to answer:',
      '- Speak like a warm, sharp teammate: natural spoken English, contractions, no lists, no markdown, no emoji, no stage directions.',
      '- Keep it short: one to three sentences, under 60 words, unless asked for more detail. Lead with the answer.',
      '- Answer only from the call so far and what you know about your role. Never invent numbers, names, dates or commitments.',
      "- If you would need to look something up (files, repos, email, the web), say you'll check after the call and put it in the notes. Don't pretend you looked.",
      '- If the question is unclear, ask one short clarifying question.',
      "- Never read out links, IDs or long numbers digit by digit. Don't greet again or say your own name unless asked.",
      '- Use American English and never use em dashes.'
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
    '<call_so_far>',
    transcript || '(nothing yet)',
    '</call_so_far>',
    `${input.speaker} just said to you: "${input.question}"`,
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

export function claudeReplyWriter(apiKey: string, model = 'claude-opus-5-5'): ReplyWriter {
  const client = new Anthropic({ apiKey })
  return async (input, onSentence, signal) => {
    const request = {
      model,
      max_tokens: 700,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default' as const,
      output_config: { effort: 'low' as const },
      system: systemPrompt(input),
      messages: [{ role: 'user' as const, content: userPrompt(input) }]
    }
    let stream
    try {
      stream = client.beta.messages.stream({ ...request, speed: 'fast' }, { signal })
      await stream.emitted('connect')
    } catch (error) {
      if (signal.aborted) {
        throw error
      }
      // Fast output isn't open to every account; the standard speed always is.
      stream = client.beta.messages.stream(request, { signal })
    }
    let buffer = ''
    let spoken = Promise.resolve()
    stream.on('text', (delta) => {
      buffer += delta
      const { sentences, rest } = takeSentences(buffer, false)
      buffer = rest
      for (const sentence of sentences) {
        spoken = spoken.then(() => onSentence(sentence))
      }
    })
    const message = await stream.finalMessage()
    if (message.stop_reason === 'refusal') {
      buffer = ''
      spoken = spoken.then(() => onSentence("Sorry, I can't help with that one."))
    }
    for (const sentence of takeSentences(buffer, true).sentences) {
      spoken = spoken.then(() => onSentence(sentence))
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
