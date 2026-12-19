// Emoji a colleague put on the person's message with `bot reply --react`, read from the turn's own
// commands so they ride the transcript to every host, window and phone that shows the chat.
import type { NativeChatMessage } from '../native-chat-types'
import { shellCode, shellSegments } from './native-chat-opened-pull-requests'
import { nativeChatToolCallScript } from './native-chat-tool-call-script'
import { pairToolBlocks } from './native-chat-tool-pairs'
import { containsEmoji } from '../../text/emoji-shortcode-catalog'

/** The few a colleague is told to use, plus common Slack names for them. */
const SHORTCODES: Readonly<Record<string, string>> = {
  '+1': '👍',
  thumbsup: '👍',
  thumbs_up: '👍',
  heart: '❤️',
  red_heart: '❤️',
  tada: '🎉',
  eyes: '👀',
  white_check_mark: '✅',
  pray: '🙏',
  raised_hands: '🙌',
  clap: '👏',
  fire: '🔥',
  rocket: '🚀',
  bulb: '💡',
  sparkles: '✨',
  star: '⭐',
  '100': '💯',
  joy: '😂',
  smile: '😄',
  ok_hand: '👌',
  muscle: '💪',
  thinking_face: '🤔',
  wave: '👋'
}

/** At most this many show on one message, so reactions stay a light touch. */
export const NATIVE_CHAT_REACTIONS_PER_MESSAGE = 3

const REACT_FLAG = /(?:^|\s)--react(?:=|\s+)(?:'([^']*)'|"([^"]*)"|(\S+))/u
const BOT_REPLY = /\bbot\s+reply\b/u

/** The emoji a reaction names: a known `:shortcode:` or the emoji itself; anything else is none. */
export function nativeChatReactionEmoji(value: string): string | null {
  const trimmed = value.trim()
  const code = /^:?([\w+-]+):?$/u.exec(trimmed)?.[1]
  if (code !== undefined && !containsEmoji(trimmed)) {
    return SHORTCODES[code.toLowerCase()] ?? null
  }
  // One emoji (with its modifiers), never words that happen to hold one.
  return containsEmoji(trimmed) && [...trimmed].length <= 8 && !/\s/u.test(trimmed) ? trimmed : null
}

/** The emoji each `bot reply --react` in a script names. */
export function nativeChatScriptReactions(script: string): string[] {
  if (!script.includes('--react') || !BOT_REPLY.test(script)) {
    return []
  }
  return shellSegments(script).flatMap((segment) => {
    // Only a command that runs `bot reply`, not text that mentions it.
    if (!BOT_REPLY.test(shellCode(segment))) {
      return []
    }
    const match = REACT_FLAG.exec(segment)
    const emoji = match ? nativeChatReactionEmoji(match[1] ?? match[2] ?? match[3] ?? '') : null
    return emoji ? [emoji] : []
  })
}

function messageReactions(message: NativeChatMessage): string[] {
  if (message.role !== 'tool' && message.role !== 'assistant') {
    return []
  }
  return pairToolBlocks(message.blocks).flatMap(({ call, result }) => {
    // Only a reaction the host took: a refused or unfinished one put nothing on the message.
    if (!call || !result || result.isError || call.state === 'running' || call.state === 'failed') {
      return []
    }
    const script = nativeChatToolCallScript(call.name, call.input)
    return script ? nativeChatScriptReactions(script) : []
  })
}

/** Reused across transcript updates: a message's blocks never change once written. */
export type NativeChatReactionsCache = WeakMap<NativeChatMessage, readonly string[]>

/** Each turn's reactions, keyed by the person's message that opened it, newest kept last. */
export function nativeChatTurnReactions(
  messages: readonly NativeChatMessage[],
  turnKeys: readonly (string | undefined)[],
  cache?: NativeChatReactionsCache
): ReadonlyMap<string, readonly string[]> {
  const byOpener = new Map<string, string[]>()
  const openerOfTurn = new Map<string, string>()
  for (const [index, message] of messages.entries()) {
    const turnKey = turnKeys[index]
    if (turnKey === undefined) {
      continue
    }
    if (message.role === 'user' && !message.from && !openerOfTurn.has(turnKey)) {
      openerOfTurn.set(turnKey, message.id)
      continue
    }
    let found = cache?.get(message)
    if (!found) {
      found = messageReactions(message)
      cache?.set(message, found)
    }
    const opener = openerOfTurn.get(turnKey)
    if (found.length === 0 || opener === undefined) {
      continue
    }
    const list = byOpener.get(opener) ?? []
    for (const emoji of found) {
      if (!list.includes(emoji)) {
        list.push(emoji)
      }
    }
    byOpener.set(opener, list.slice(-NATIVE_CHAT_REACTIONS_PER_MESSAGE))
  }
  return byOpener
}
