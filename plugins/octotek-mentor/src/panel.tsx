// The Mentor sidebar panel: lessons from agent work, spaced review, the concept glossary and
// progress. Everything it shows comes from the worker; the panel keeps only view state.
import {
  Badge,
  Button,
  Callout,
  Heading,
  plugin,
  read,
  Row,
  set,
  Spinner,
  Stack,
  Tab,
  Tabs,
  Text,
  type PanelContext
} from 'orca'
import { conceptsTab } from './ui/concepts-tab'
import { lessonsTab } from './ui/lessons-tab'
import { pauseButton, pauseChoices, pausedBanner } from './ui/pause-menu'
import { progressTab } from './ui/progress-tab'
import { reviewTab } from './ui/review-tab'
import { loadError, notice, refresh, selectTab, tab, view } from './ui/store'

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(plugin.on('mentor.changed', () => void refresh()))
  void refresh()
}

export default function Panel() {
  const data = read(view)
  const current = read(tab)
  const info = read(notice)
  if (!data) {
    const error = read(loadError)
    return error ? (
      <Callout tone="danger" title="Mentor could not start" icon="error">
        <Text size="sm">{error}</Text>
      </Callout>
    ) : (
      <Spinner label="Loading Mentor" />
    )
  }
  return (
    <Stack gap="md">
      <Row justify="between" align="center">
        <Heading level={2}>Mentor</Heading>
        <Row gap="xs">
          {data.summary.streak > 0 ? (
            <Badge tone="success">{`${data.summary.streak}-day streak`}</Badge>
          ) : null}
          {data.summary.newLessons > 0 ? (
            <Badge tone="accent">{`${data.summary.newLessons} new`}</Badge>
          ) : null}
          {pauseButton(data.paused)}
        </Row>
      </Row>
      {pauseChoices()}
      {pausedBanner(data.paused)}
      {info ? (
        <Callout tone="neutral" icon="info">
          <Row justify="between" gap="sm">
            <Text size="sm">{info}</Text>
            <Button size="xs" variant="ghost" onPress={() => set(notice, null)}>
              OK
            </Button>
          </Row>
        </Callout>
      ) : null}
      <Tabs label="Mentor sections" value={current} onChange={selectTab}>
        <Tab value="lessons" label="Lessons" icon="lightbulb">
          {lessonsTab(data)}
        </Tab>
        <Tab
          value="review"
          label={data.summary.dueCards ? `Review (${data.summary.dueCards})` : 'Review'}
          icon="refresh"
        >
          {reviewTab()}
        </Tab>
        <Tab value="concepts" label="Concepts" icon="book">
          {conceptsTab()}
        </Tab>
        <Tab value="progress" label="Progress" icon="bar-chart-3">
          {progressTab(data)}
        </Tab>
      </Tabs>
    </Stack>
  )
}
