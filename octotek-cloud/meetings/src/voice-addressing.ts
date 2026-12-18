// Whether a spoken line talks to one of the colleagues in the call, and what it wants. Speech to text
// spells names loosely ("Miso" heard as "Meso" or "Mi so"), so names match within one letter.

export type Addressee = { botId: string; name: string }

export type Addressing = {
  botId: string
  /** What to answer: leave the call, go quiet, pick up an answer that was cut off, or reply. */
  intent: 'leave' | 'quiet' | 'resume' | 'ask'
}

const REQUEST = new Set([
  'what',
  'whats',
  "what's",
  'why',
  'how',
  'when',
  'where',
  'who',
  'which',
  'can',
  'could',
  'would',
  'will',
  'do',
  'does',
  'did',
  'is',
  'are',
  'should',
  'tell',
  'give',
  'summarize',
  'recap',
  'remind',
  'explain',
  'please',
  'any',
  'leave',
  'stop',
  'you'
])

const FILLERS = new Set([
  'hey',
  'hi',
  'hello',
  'ok',
  'okay',
  'so',
  'and',
  'um',
  'uh',
  'yo',
  'well',
  'right',
  'alright',
  'now',
  'oh',
  'but'
])

function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9']+/)
    .filter(Boolean)
}

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) {
    return true
  }
  if (Math.abs(a.length - b.length) > 1) {
    return false
  }
  let i = 0
  let j = 0
  let edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
      continue
    }
    if (++edits > 1) {
      return false
    }
    if (a.length > b.length) {
      i++
    } else if (b.length > a.length) {
      j++
    } else {
      i++
      j++
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1
}

/** Edits between two short words (insert, delete or change a letter). */
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j]! + 1,
        next[j - 1]! + 1,
        row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
    }
    row = next
  }
  return row[b.length]!
}

/** One heard word (or two run together) against a name: short names must match exactly, longer
 *  ones opening a line may be off by two letters ("Bosco" heard as "osgo"). */
function sounds(heard: string[], at: number, name: string, loose = false): number {
  const one = heard[at]
  if (!one) {
    return 0
  }
  const close = (candidate: string) =>
    candidate === name ||
    (name.length >= 4 && editDistanceAtMostOne(candidate, name)) ||
    (loose && name.length >= 5 && candidate.length >= 3 && editDistance(candidate, name) <= 2)
  if (close(one)) {
    return 1
  }
  const two = heard[at + 1]
  return two && close(one + two) ? 2 : 0
}

function nameKey(name: string): string {
  return words(name)[0] ?? ''
}

/**
 * The colleague a line speaks to, when its name opens the line (after a "hey" or "okay") and is
 * followed by a pause or a request, or closes it ("what do you think, Nova?").
 */
export function addressedTo(text: string, colleagues: Addressee[]): Addressing | null {
  const heard = words(text)
  if (heard.length === 0) {
    return null
  }
  let start = 0
  while (start < heard.length - 1 && start < 2 && FILLERS.has(heard[start]!)) {
    start++
  }
  for (const colleague of colleagues) {
    const name = nameKey(colleague.name)
    if (!name) {
      continue
    }
    const opening = sounds(heard, start, name, true)
    const closingAt = Math.max(start + 1, heard.length - 2)
    let closing = 0
    for (let at = closingAt; at < heard.length && !closing; at++) {
      const span = sounds(heard, at, name)
      closing = span && at + span >= heard.length ? span : 0
    }
    // An opening name needs a pause after it or a request behind it: "Nova sent the deck" is news.
    const asked =
      opening &&
      (/[,!?:.]$/.test(text.trim().split(/\s+/)[start + opening - 1] ?? '') ||
        REQUEST.has(heard[start + opening] ?? ''))
    if (!asked && !closing) {
      continue
    }
    const rest = asked ? heard.slice(start + opening) : heard.slice(0, heard.length - closing)
    return { botId: colleague.botId, intent: intentOf(rest) }
  }
  return null
}

function intentOf(rest: string[]): Addressing['intent'] {
  const said = ` ${rest.join(' ')} `
  if (
    rest.length <= 14 &&
    / (remove yourself|leave (the|this) (call|meeting)|head out|hang up|exit (the|this) (call|meeting)|(drop|get) (off|out)( of)?( (the|this) (call|meeting)| now)? $)/.test(
      said
    )
  ) {
    return 'leave'
  }
  if (rest.length <= 8 && RESUME.test(said)) {
    return 'resume'
  }
  if (rest.length <= 8) {
    if (
      / (please )?(leave|go|drop off|hop off)( now| the call| the meeting)?( please)? $/.test(said)
    ) {
      return 'leave'
    }
    if (/ you can (go|leave|drop off)( now)? $/.test(said)) {
      return 'leave'
    }
    if (
      / (stop talking|be quiet|quiet|hush|shush|stop|mute|stay quiet|that's enough) /.test(said)
    ) {
      return 'quiet'
    }
  }
  return 'ask'
}

/** Asking it to pick up where it was cut off: "go on", "you can continue", "sorry, go ahead". */
const RESUME =
  /^ (sorry |ok |okay |yeah |yes |please |you can |go ahead and )*(continue|go on|keep going|carry on|go ahead|resume|finish (that|it|what you were saying|your (answer|thought))|what were you saying|as you were( saying)?|you were saying)( please| then| now)? $/

/** Telling whoever is talking to stop: "stop", "stop talking", "hold on", "wait", "be quiet". */
const STOP =
  /^ (please |hey |ok |okay |sorry |can you |could you |will you |just )*(stop|stop talking|stop it|stop there|be quiet|quiet|hush|shush|shut up|hold on|hang on|wait|pause|enough|that's enough|one sec|one second)( please| now| for a (sec|second|moment))?( |$)/

/** A short line (the name already taken out) that tells it to stop. */
export function isStop(text: string): boolean {
  const heard = words(text).filter((word) => !FILLERS.has(word))
  return heard.length > 0 && heard.length <= 8 && STOP.test(` ${heard.join(' ')} `)
}

/** What the last words after a colleague's name ask for, anywhere in a line: "can you stop
 *  talking, Bosco, continue" ends in "continue". Only stop, go on or leave; questions go the usual way. */
export function lastCommand(
  text: string,
  colleagues: Addressee[]
): { botId: string; intent: 'quiet' | 'resume' | 'leave' } | null {
  const heard = words(text)
  let found: { botId: string; after: number } | null = null
  for (const colleague of colleagues) {
    const key = nameKey(colleague.name)
    if (!key) {
      continue
    }
    for (let at = 0; at < heard.length; at++) {
      const span = sounds(heard, at, key, true)
      if (span && (!found || at + span > found.after)) {
        found = { botId: colleague.botId, after: at + span }
      }
    }
  }
  if (!found) {
    return null
  }
  const rest = heard.slice(found.after)
  if (rest.length === 0 || rest.length > 5) {
    return null
  }
  const intent = intentOf(rest)
  if (intent === 'ask') {
    return isStop(rest.join(' ')) ? { botId: found.botId, intent: 'quiet' } : null
  }
  return { botId: found.botId, intent }
}

/** What a short line wants when it is clear without a name: stop, go on or leave. */
export function commandOf(text: string): 'quiet' | 'resume' | null {
  if (isStop(text)) {
    return 'quiet'
  }
  return isResume(text) ? 'resume' : null
}

/** A short line, without a name, asking whoever was cut off to go on. */
export function isResume(text: string): boolean {
  const heard = words(text)
  return heard.length > 0 && heard.length <= 8 && RESUME.test(` ${heard.join(' ')} `)
}

/** The name heard anywhere near the start of a line still being said: someone calling it mid-answer. */
export function mentions(text: string, name: string): boolean {
  const heard = words(text)
  const key = nameKey(name)
  if (!key) {
    return false
  }
  for (let at = 0; at < Math.min(heard.length, 4); at++) {
    if (sounds(heard, at, key, true)) {
      return true
    }
  }
  return false
}

const NOT_A_NAME = new Set([
  ...FILLERS,
  ...REQUEST,
  'i',
  'we',
  'they',
  'he',
  'she',
  'it',
  'that',
  'this',
  'there',
  'then',
  'maybe',
  'also',
  'yeah',
  'yes',
  'no',
  'sure',
  'thanks',
  'thank',
  'guys',
  'everyone',
  'team',
  'folks',
  'someone',
  'anyone',
  'somebody'
])

/**
 * A line that opens by calling someone and asking them something ("Osgo, can you…"), where the
 * name is not one anyone here has: with a single colleague in the call, most likely its name misheard.
 */
export function callsSomeone(text: string, knownNames: string[]): boolean {
  const heard = words(text)
  let start = 0
  while (start < heard.length - 1 && start < 2 && FILLERS.has(heard[start]!)) {
    start++
  }
  const name = heard[start]
  const next = heard[start + 1]
  if (!name || !next || name.length < 3 || NOT_A_NAME.has(name)) {
    return false
  }
  if (knownNames.some((known) => words(known).includes(name))) {
    return false
  }
  return [
    'can',
    'could',
    'would',
    'will',
    'please',
    'tell',
    'what',
    'do',
    'give',
    'stop',
    'continue',
    'wait',
    'hold'
  ].includes(next)
}

/** The words after the opening name of a line, for a name heard wrong. */
export function afterOpeningName(text: string): string {
  const heard = words(text)
  let start = 0
  while (start < heard.length - 1 && start < 2 && FILLERS.has(heard[start]!)) {
    start++
  }
  return heard.slice(start + 1).join(' ')
}

/** A line that clearly asks something, for follow-ups that skip the name. */
export function isQuestion(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed.endsWith('?')) {
    return true
  }
  return /^(what|why|how|when|where|who|which|can|could|would|will|do|does|did|is|are|should|tell me|any)\b/i.test(
    trimmed
  )
}
