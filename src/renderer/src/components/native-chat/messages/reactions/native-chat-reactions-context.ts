import { createContext, useContext, useMemo } from 'react'
import {
  nativeChatTurnReactions,
  type NativeChatReactionsCache
} from '../../../../../../shared/native-chat/tools/native-chat-turn-reactions'
import type { NativeChatTurnRows } from '../../conversation/slots/use-native-chat-turn-membership'

export type NativeChatReactions = {
  /** The colleague's chosen emoji, by the person's message they went on. */
  byMessage: ReadonlyMap<string, readonly string[]>
  /** The person's message a colleague is working on right now, which shows 👀. */
  checkingMessageId: string | undefined
}

const NONE: NativeChatReactions = { byMessage: new Map(), checkingMessageId: undefined }

export const NativeChatReactionsContext = createContext<NativeChatReactions>(NONE)

export function useNativeChatMessageReactions(messageId: string): {
  emoji: readonly string[]
  checking: boolean
} {
  const reactions = useContext(NativeChatReactionsContext)
  return {
    emoji: reactions.byMessage.get(messageId) ?? [],
    checking: reactions.checkingMessageId === messageId
  }
}

// Per message: a streaming reply rescans only the rows it changed.
const cache: NativeChatReactionsCache = new WeakMap()

/** Reactions for a colleague's chat; other chats show none. */
export function useNativeChatReactions(
  turns: NativeChatTurnRows | null,
  { botChat, working }: { botChat: boolean; working: boolean }
): NativeChatReactions {
  const messages = turns ? (turns.structureMessages ?? turns.messages) : null
  const turnKeys = turns?.turnKeys
  const liveTurnKey = turns?.liveTurnKey
  const byMessage = useMemo(
    () =>
      botChat && messages && turnKeys
        ? nativeChatTurnReactions(messages, turnKeys, cache)
        : NONE.byMessage,
    [botChat, messages, turnKeys]
  )
  const checkingMessageId = useMemo(() => {
    if (!botChat || !working || !messages || !turnKeys || liveTurnKey === undefined) {
      return undefined
    }
    const index = turnKeys.findIndex(
      (key, at) => key === liveTurnKey && messages[at]?.role === 'user' && !messages[at]?.from
    )
    return index === -1 ? undefined : messages[index]!.id
  }, [botChat, working, messages, turnKeys, liveTurnKey])
  return useMemo(
    () =>
      byMessage.size === 0 && checkingMessageId === undefined
        ? NONE
        : { byMessage, checkingMessageId },
    [byMessage, checkingMessageId]
  )
}
