// Spaced retrieval practice: answer from memory, then grade yourself.
import {
  Badge,
  Box,
  Button,
  Card,
  CodeView,
  EmptyState,
  Markdown,
  plugin,
  read,
  RelativeTime,
  Row,
  set,
  Spinner,
  Stack,
  Text
} from 'orca'
import type { Card as ReviewCard, Grade } from '../core/types'
import { review, answerShown, KIND_LABEL, run } from './store'

function grade(card: ReviewCard, value: Grade): void {
  void run(async () => {
    set(review, await plugin.request('mentor.grade', { cardId: card.id, grade: value }))
    set(answerShown, false)
  })
}

export function reviewTab() {
  const data = read(review)
  if (!data) {
    return <Spinner label="Loading reviews" />
  }
  const card = data.due[0]
  if (!card) {
    return (
      <EmptyState
        icon="check"
        title="Nothing to review right now"
        description={
          data.reviewedToday
            ? `You reviewed ${data.reviewedToday} card${data.reviewedToday === 1 ? '' : 's'} today.`
            : 'Cards from your lessons come back here on a spaced schedule.'
        }
      >
        {data.nextDueAt ? (
          <Text size="sm" muted>
            Next card <RelativeTime at={data.nextDueAt} />
          </Text>
        ) : null}
      </EmptyState>
    )
  }
  const shown = read(answerShown)
  return (
    <Stack gap="md">
      <Row justify="between">
        <Text size="sm" muted>
          {data.due.length} due · {data.reviewedToday} done today
        </Text>
        <Badge tone="accent">{KIND_LABEL[card.kind]}</Badge>
      </Row>
      <Card>
        <Stack gap="sm">
          <Markdown content={card.prompt} />
          {card.code ? (
            <CodeView
              code={card.code}
              language={card.kind === 'parsons' ? 'plaintext' : card.language}
              maxHeight="sm"
            />
          ) : null}
          {shown ? (
            <Stack gap="sm">
              <Box border padding="sm" radius="md" background="muted">
                <Markdown content={card.answer} />
              </Box>
              <Text size="xs" muted>
                How well did you remember it?
              </Text>
              <Row gap="xs" wrap>
                <Button
                  size="sm"
                  tone="danger"
                  variant="outline"
                  tooltip="Show it again in 10 minutes"
                  onPress={() => grade(card, 'again')}
                >
                  Forgot
                </Button>
                <Button size="sm" variant="outline" onPress={() => grade(card, 'hard')}>
                  Hard
                </Button>
                <Button size="sm" tone="success" onPress={() => grade(card, 'good')}>
                  Good
                </Button>
                <Button size="sm" variant="outline" onPress={() => grade(card, 'easy')}>
                  Easy
                </Button>
              </Row>
            </Stack>
          ) : (
            <Stack gap="xs">
              <Text size="xs" muted>
                Answer it in your head first: pulling it from memory is what makes it stick.
              </Text>
              <Row>
                <Button size="sm" onPress={() => set(answerShown, true)}>
                  Show answer
                </Button>
              </Row>
            </Stack>
          )}
        </Stack>
      </Card>
    </Stack>
  )
}
