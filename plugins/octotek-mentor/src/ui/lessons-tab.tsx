// The Lessons tab: status, actions and the lesson list.
import { Button, Callout, EmptyState, plugin, RelativeTime, Row, Spinner, Stack, Text } from 'orca'
import type { MentorView } from '../protocol'
import { run } from './store'
import { lessonCard } from './lesson-card'

function statusLine(data: MentorView) {
  if (data.pausedUntil) {
    return (
      <Callout tone="neutral" title="Mentor is paused" icon="pause">
        <Row gap="sm" justify="between">
          <Text size="sm">
            Back <RelativeTime at={data.pausedUntil} />
          </Text>
          <Button
            size="sm"
            variant="outline"
            onPress={() =>
              void run(async () => void (await plugin.request('mentor.pause', { minutes: null })))
            }
          >
            Resume now
          </Button>
        </Row>
      </Callout>
    )
  }
  if (!data.enabled) {
    return (
      <Callout tone="neutral" title="New lessons are off" icon="info">
        <Text size="sm">
          Turn on Make lessons from agent work under Settings → Plugins → OctoTEK Mentor.
        </Text>
      </Callout>
    )
  }
  if (data.busy > 0) {
    return (
      <Row gap="sm">
        <Spinner label="Writing a lesson" />
        <Text size="sm" muted>
          Writing a lesson from the latest agent change…
        </Text>
      </Row>
    )
  }
  return null
}

export function lessonsTab(data: MentorView) {
  const visible = data.lessons
  return (
    <Stack gap="md">
      {statusLine(data)}
      {data.lastError ? (
        <Callout tone="warning" title="The last lesson was written offline" icon="warning">
          <Text size="sm">{data.lastError.message}</Text>
        </Callout>
      ) : null}
      <Row gap="xs" wrap>
        <Button
          size="sm"
          icon="zap"
          onPress={() =>
            void run(async () => (await plugin.request('mentor.explainLatest')).message)
          }
        >
          Explain latest change
        </Button>
        {data.pausedUntil ? null : (
          <Button
            size="sm"
            variant="ghost"
            icon="pause"
            onPress={() =>
              void run(async () => void (await plugin.request('mentor.pause', { minutes: 60 })))
            }
          >
            Pause 1 hour
          </Button>
        )}
      </Row>
      {visible.length === 0 ? (
        <EmptyState
          icon="lightbulb"
          title="Your agents' work becomes lessons here"
          description="When an agent finishes a turn, Mentor picks the most teachable piece of code it wrote and explains how and why it works. Try a sample to see one."
        >
          <Button
            size="sm"
            variant="outline"
            onPress={() => void run(async () => (await plugin.request('mentor.sample')).message)}
          >
            Try a sample lesson
          </Button>
        </EmptyState>
      ) : (
        visible.map((lesson) => lessonCard(lesson, data))
      )}
    </Stack>
  )
}
