import { describe, expect, it } from 'vitest'
import type { NativeChatMessage } from '../native-chat-types'
import { nativeChatScriptReactions, nativeChatTurnReactions } from './native-chat-turn-reactions'

function row(
  id: string,
  role: NativeChatMessage['role'],
  blocks: NativeChatMessage['blocks']
): NativeChatMessage {
  return { id, role, blocks, timestamp: 0, source: 'transcript' }
}

function bash(command: string, isError = false): NativeChatMessage['blocks'] {
  return [
    { type: 'tool-call', name: 'Bash', input: { command }, callId: 'c' },
    { type: 'tool-result', output: '', isError, callId: 'c' }
  ]
}

describe('nativeChatScriptReactions', () => {
  it('reads the emoji a bot reply reacts with, by shortcode or emoji', () => {
    expect(
      nativeChatScriptReactions(`"\${ORCA_CLI_COMMAND:-orca}" bot reply --react ':heart:'`)
    ).toEqual(['❤️'])
    expect(nativeChatScriptReactions('pintella bot reply --react=👍')).toEqual(['👍'])
    expect(nativeChatScriptReactions('orca bot reply --react "+1" && echo done')).toEqual(['👍'])
  })

  it('ignores text that only mentions the command and unknown names', () => {
    expect(nativeChatScriptReactions(`echo "orca bot reply --react :heart:"`)).toEqual([])
    expect(nativeChatScriptReactions('orca bot reply --react :not_an_emoji:')).toEqual([])
    expect(nativeChatScriptReactions('orca bot reply --text hi')).toEqual([])
  })
})

describe('nativeChatTurnReactions', () => {
  it('puts a turn’s accepted reactions on the message that opened it', () => {
    const messages = [
      row('u1', 'user', [{ type: 'text', text: 'What about dark mode?' }]),
      row('t1', 'tool', bash('orca bot reply --react :heart:')),
      row('t2', 'tool', bash('orca bot reply --react :tada:', true)),
      row('a1', 'assistant', [{ type: 'text', text: 'Love it.' }]),
      row('u2', 'user', [{ type: 'text', text: 'thanks' }]),
      row('t3', 'tool', bash('orca bot reply --react :+1:'))
    ]
    const reactions = nativeChatTurnReactions(messages, ['u1', 'u1', 'u1', 'u1', 'u2', 'u2'])
    expect(Object.fromEntries(reactions)).toEqual({ u1: ['❤️'], u2: ['👍'] })
  })
})
