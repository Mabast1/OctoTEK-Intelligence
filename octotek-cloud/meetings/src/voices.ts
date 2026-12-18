// The voices a colleague can speak with in calls: a small set of warm, clear voices from the speech
// service's default library, so every account can use them with no setup. The app lists the same ids.

export type Voice = {
  id: string
  /** Stable key the app translates into a label ("Friendly, American"). */
  key: string
  gender: 'female' | 'male'
}

export const VOICES: readonly Voice[] = [
  { id: 'XrExE9yKIg1WjnnlVkGX', key: 'friendly_us_f', gender: 'female' },
  { id: 'cjVigY5qzO86Huf0OWal', key: 'friendly_us_m', gender: 'male' },
  { id: 'FGY2WhTYpPnrIDTdsKH5', key: 'upbeat_us_f', gender: 'female' },
  { id: 'bIHbv24MWmeRgasZH58o', key: 'easygoing_us_m', gender: 'male' },
  { id: 'cgSgspJ2msm6clMCkdW9', key: 'expressive_us_f', gender: 'female' },
  { id: 'iP95p4xoKVk53GoZ742B', key: 'casual_us_m', gender: 'male' },
  { id: 'EXAVITQu4vr4xnSDxMaL', key: 'soft_us_f', gender: 'female' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ', key: 'clear_us_m', gender: 'male' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', key: 'warm_uk_f', gender: 'female' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', key: 'warm_uk_m', gender: 'male' },
  { id: 'Xb7hH8MSUJpSbSDYk0k2', key: 'confident_uk_f', gender: 'female' },
  { id: 'IKne3meq5aSn9XLyUdCD', key: 'natural_au_m', gender: 'male' }
]

export function isVoiceId(id: string): boolean {
  return VOICES.some((voice) => voice.id === id)
}

/** A colleague without a chosen voice still sounds like itself every call, and unlike its neighbors. */
export function defaultVoiceFor(botId: string): string {
  let hash = 2166136261
  for (let index = 0; index < botId.length; index++) {
    hash = Math.imul(hash ^ botId.charCodeAt(index), 16777619)
  }
  return VOICES[(hash >>> 0) % VOICES.length]!.id
}
