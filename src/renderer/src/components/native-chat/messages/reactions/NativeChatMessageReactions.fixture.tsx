import { defineFixture } from '../../../../component-fixtures/component-fixture'
import type { NativeChatMessage } from '../../../../../../shared/native-chat/native-chat-types'
import { MessageRow } from '../rows/NativeChatMessageRow'
import { NativeChatReactionsContext } from './native-chat-reactions-context'

function text(id: string, role: 'user' | 'assistant', words: string): NativeChatMessage {
  return { id, role, timestamp: 0, source: 'transcript', blocks: [{ type: 'text', text: words }] }
}

const CONVERSATION: NativeChatMessage[] = [
  text('u1', 'user', 'What if the weekly report also showed which colleague closed each ticket?'),
  text(
    'a1',
    'assistant',
    'Great idea. I added a "Closed by" column and grouped the totals per colleague.'
  ),
  text('u2', 'user', 'Ship the Monday report to the team channel at 9 AM.'),
  text('a2', 'assistant', 'Done. It goes out every Monday at 9:00 AM.'),
  text('u3', 'user', 'thanks!'),
  text('u4', 'user', 'Can you check why the invoice sync failed last night?')
]

function Conversation({ checking }: { checking?: string }): React.JSX.Element {
  return (
    <NativeChatReactionsContext
      value={{
        byMessage: new Map([
          ['u1', ['❤️']],
          ['u2', ['👍']],
          ['u3', ['🙏']]
        ]),
        checkingMessageId: checking
      }}
    >
      <div className="native-chat-appearance flex flex-col gap-4 bg-chat-pane p-4">
        {CONVERSATION.map((message) => (
          <MessageRow
            key={message.id}
            agentName="Claude"
            message={message}
            expandSignal={false}
            onScrollMessageToTop={() => {}}
          />
        ))}
      </div>
    </NativeChatReactionsContext>
  )
}

export const colleagueReactions = defineFixture({
  width: 640,
  render: () => <Conversation checking="u4" />
})
