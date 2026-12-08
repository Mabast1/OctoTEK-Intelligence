// Ask the tutor: one conversation per concept, quick actions, a three-question quiz, and saving
// any answer as a review card.
import {
  Badge,
  Box,
  Button,
  Callout,
  Input,
  Markdown,
  plugin,
  read,
  Row,
  set,
  Spinner,
  Stack,
  Text
} from 'orca'
import { QUIZ_LENGTH } from '../core/tutor'
import type { TutorAction, TutorMessage } from '../core/types'
import type { ConceptPage } from '../protocol'
import { sendTutor, tutorBusy, tutorCall, tutorDraft, tutorError } from './store'
import { visualView } from './visual-view'

const QUICK: { action: TutorAction; label: string }[] = [
  { action: 'simple', label: 'Explain it simply' },
  { action: 'example', label: 'Show another example' },
  { action: 'visual', label: 'Show me visually' },
  { action: 'when-not', label: 'When should I not use it?' },
  { action: 'compare', label: 'Compare it with…' },
  { action: 'quiz', label: 'Quiz me' }
]

function bubble(message: TutorMessage, language: string | undefined) {
  if (message.role === 'learner') {
    return (
      <Box key={message.id} background="muted" radius="md" padding="sm">
        <Text size="sm">{message.text}</Text>
      </Box>
    )
  }
  return (
    <Box key={message.id} border radius="md" padding="sm">
      <Stack gap="sm">
        <Markdown content={message.text} />
        {message.visual ? visualView(message.visual, language) : null}
        <Row>
          {message.savedCardId ? (
            <Badge tone="success">Saved as a review card</Badge>
          ) : (
            <Button
              size="xs"
              variant="ghost"
              icon="add"
              tooltip={message.card ? `Card: ${message.card.front}` : 'Review this answer later'}
              onPress={() =>
                void tutorCall((conceptId) =>
                  plugin.request('mentor.saveTutorCard', { conceptId, messageId: message.id })
                )
              }
            >
              Save as card
            </Button>
          )}
        </Row>
      </Stack>
    </Box>
  )
}

export function tutorChat(page: ConceptPage) {
  const busy = read(tutorBusy)
  const draft = read(tutorDraft)
  const error = read(tutorError)
  const { quiz, messages } = page.thread
  const language = page.lessons[0]?.snippet.language
  const blocked = page.tutorBlocked
  const send = () => {
    const text = read(tutorDraft).trim()
    if (text.toLowerCase().startsWith('compare it with')) {
      void sendTutor('compare', text.replace(/^compare it with\W*/i, ''))
    } else if (text) {
      void sendTutor('ask', text)
    }
  }
  return (
    <Stack gap="sm">
      {blocked ? (
        <Callout tone="neutral" icon="info">
          <Text size="sm">{blocked}</Text>
        </Callout>
      ) : null}
      {messages.length === 0 ? (
        <Text size="sm" muted>
          Ask anything about {page.row.name}, or start with a quick action. Answers use your own
          code where they can, and any answer can become a review card.
        </Text>
      ) : (
        <Box maxHeight={420} scroll="y">
          <Stack gap="sm">{messages.map((m) => bubble(m, language))}</Stack>
        </Box>
      )}
      {quiz ? (
        <Row gap="sm" justify="between">
          <Badge tone="accent">{`Quiz: question ${quiz.step} of ${QUIZ_LENGTH}${quiz.attempts ? ' · second try' : ''}`}</Badge>
          <Button
            size="xs"
            variant="ghost"
            onPress={() =>
              void tutorCall((conceptId) => plugin.request('mentor.tutorStopQuiz', { conceptId }))
            }
          >
            Stop quiz
          </Button>
        </Row>
      ) : null}
      {error ? (
        <Callout tone="warning" icon="warning">
          <Text size="sm">{error}</Text>
        </Callout>
      ) : null}
      <Row gap="xs" wrap>
        {QUICK.map(({ action, label }) => (
          <Button
            key={action}
            size="xs"
            variant="outline"
            disabled={busy !== null || blocked !== null}
            onPress={() =>
              action === 'compare' ? set(tutorDraft, 'Compare it with ') : void sendTutor(action)
            }
          >
            {label}
          </Button>
        ))}
      </Row>
      <Input
        label={quiz ? 'Your answer' : 'Ask the tutor'}
        labelHidden
        placeholder={quiz ? 'Type your answer…' : `Ask about ${page.row.name}…`}
        value={draft}
        disabled={busy !== null || blocked !== null}
        onChange={(value) => set(tutorDraft, value)}
        onSubmit={send}
      />
      <Row gap="sm">
        <Button
          size="sm"
          disabled={busy !== null || blocked !== null || !draft.trim()}
          onPress={send}
        >
          {quiz ? 'Answer' : 'Send'}
        </Button>
        {busy ? <Spinner label="The tutor is thinking" /> : null}
      </Row>
    </Stack>
  )
}
