// The live transcript: Recall's transcript events folded into lines (one per speaker turn), and
// the plain text the notes are written from.

export type TranscriptLine = {
  seq: number
  speaker: string
  speakerId: string
  /** Seconds from the start of the recording. */
  start: number
  end: number
  text: string
}

type RecallWord = {
  text?: string
  start_timestamp?: { relative?: number } | null
  end_timestamp?: { relative?: number } | null
}

export type RecallTranscriptEvent = {
  event: string
  data?: {
    data?: {
      words?: RecallWord[]
      participant?: { id?: number | string; name?: string | null }
    }
    bot?: { id?: string; metadata?: Record<string, string> }
  }
}

/** One utterance from a final transcript event, or null for one with no words. */
export function utteranceOf(event: RecallTranscriptEvent): Omit<TranscriptLine, 'seq'> | null {
  const words = event.data?.data?.words ?? []
  const text = words
    .map((word) => (word.text ?? '').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+([,.!?;:])/g, '$1')
  if (!text) {
    return null
  }
  const participant = event.data?.data?.participant
  const start = words[0]?.start_timestamp?.relative ?? 0
  const end = words.at(-1)?.end_timestamp?.relative ?? start
  return {
    speaker: participant?.name?.trim() || 'Someone',
    speakerId: String(participant?.id ?? participant?.name ?? 'unknown'),
    start,
    end: end ?? start,
    text
  }
}

/** Joins an utterance onto the previous line when it is the same speaker continuing within 4 s. */
export function mergeInto(
  last: TranscriptLine | undefined,
  next: Omit<TranscriptLine, 'seq'>
): { replace: boolean; line: Omit<TranscriptLine, 'seq'> } {
  if (
    last &&
    last.speakerId === next.speakerId &&
    next.start - last.end <= 4 &&
    last.text.length < 1200
  ) {
    return { replace: true, line: { ...last, end: next.end, text: `${last.text} ${next.text}` } }
  }
  return { replace: false, line: next }
}

export function clock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const two = (value: number) => String(value).padStart(2, '0')
  return hours > 0 ? `${hours}:${two(minutes)}:${two(secs)}` : `${minutes}:${two(secs)}`
}

export function transcriptText(lines: TranscriptLine[]): string {
  return lines.map((line) => `[${clock(line.start)}] ${line.speaker}: ${line.text}`).join('\n')
}
