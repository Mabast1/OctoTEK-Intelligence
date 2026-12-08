// Streak, mastery and how lessons are made.
import { Button, Card, Input, KeyValue, plugin, Progress, read, Row, set, Stack, Text } from 'orca'
import type { MentorView } from '../protocol'
import { apiKeyDraft, PROVIDER_LABEL, refresh, run } from './store'

export function progressTab(data: MentorView) {
  const { summary } = data
  const total =
    summary.stages.new + summary.stages.learning + summary.stages.familiar + summary.stages.mastered
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0)
  return (
    <Stack gap="md">
      <KeyValue
        items={[
          { label: 'Streak', value: `${summary.streak} day${summary.streak === 1 ? '' : 's'}` },
          { label: 'Lessons today', value: `${summary.lessonsToday} of ${data.dailyLessonCap}` },
          { label: 'Reviews today', value: String(summary.reviewsToday) },
          {
            label: 'AI uses today',
            value:
              data.provider === 'offline'
                ? 'None (built-in library)'
                : `${data.aiUsesToday} of ${data.dailyAiUses}`,
            tone:
              data.provider !== 'offline' && data.aiUsesToday >= data.dailyAiUses
                ? 'warning'
                : undefined
          },
          { label: 'All lessons', value: String(summary.totalLessons) }
        ]}
      />
      <Card title="Concepts" description={`${total} seen in your projects`}>
        <Stack gap="sm">
          <Progress
            label={`Mastered: ${summary.stages.mastered}`}
            value={pct(summary.stages.mastered)}
          />
          <Progress
            label={`Familiar: ${summary.stages.familiar}`}
            value={pct(summary.stages.familiar)}
          />
          <Progress
            label={`Learning: ${summary.stages.learning + summary.stages.new}`}
            value={pct(summary.stages.learning + summary.stages.new)}
          />
        </Stack>
      </Card>
      <Card
        title="How lessons are made"
        description={`${PROVIDER_LABEL[data.provider]} · ${data.level} level`}
      >
        <Stack gap="sm">
          {data.provider === 'anthropic-api' ? (
            <Stack gap="xs">
              <Input
                label="Anthropic API key"
                type="password"
                placeholder={data.hasApiKey ? 'Saved. Paste a new key to replace it.' : 'sk-ant-…'}
                value={read(apiKeyDraft)}
                onChange={(value) => set(apiKeyDraft, value)}
              />
              <Row gap="xs">
                <Button
                  size="sm"
                  disabled={!read(apiKeyDraft).trim()}
                  onPress={() =>
                    void run(async () => {
                      await plugin.request('mentor.setApiKey', { key: read(apiKeyDraft) })
                      set(apiKeyDraft, '')
                      await refresh()
                      return 'API key saved in the app’s encrypted secrets.'
                    })
                  }
                >
                  Save key
                </Button>
                {data.hasApiKey ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={() =>
                      void run(async () => {
                        await plugin.request('mentor.setApiKey', { key: null })
                        await refresh()
                      })
                    }
                  >
                    Remove key
                  </Button>
                ) : null}
              </Row>
            </Stack>
          ) : null}
          <Text size="sm" muted>
            Change who writes lessons, your level, daily limits and learning goals under Settings →
            Plugins → OctoTEK Mentor.
          </Text>
        </Stack>
      </Card>
    </Stack>
  )
}
