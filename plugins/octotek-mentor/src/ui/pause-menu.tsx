// Pause controls: a header button that opens the three choices, and the banner shown while paused.
import { Button, Callout, IconButton, read, RelativeTime, Row, set, Stack, Text } from 'orca'
import type { PauseInfo } from '../core/limits'
import { pauseMentor, pauseMenuOpen } from './store'

/** The header control: Pause… while running, Resume while paused. */
export function pauseButton(paused: PauseInfo) {
  if (paused) {
    return (
      <Button size="xs" variant="outline" icon="play" onPress={() => void pauseMentor('resume')}>
        Resume
      </Button>
    )
  }
  return (
    <IconButton
      icon="pause"
      label="Pause Mentor"
      tooltip="Pause Mentor: no AI requests while paused"
      size="sm"
      variant="ghost"
      onPress={() => set(pauseMenuOpen, !read(pauseMenuOpen))}
    />
  )
}

/** The pause choices, shown under the header when the pause button is pressed. */
export function pauseChoices() {
  if (!read(pauseMenuOpen)) {
    return null
  }
  return (
    <Callout tone="neutral" title="Pause Mentor" icon="pause">
      <Stack gap="sm">
        <Text size="sm" muted>
          While paused Mentor makes no AI requests and does not read agent turns. Reviews, concepts
          and past lessons keep working.
        </Text>
        <Row gap="xs" wrap>
          <Button size="sm" variant="outline" onPress={() => void pauseMentor('hour')}>
            For 1 hour
          </Button>
          <Button size="sm" variant="outline" onPress={() => void pauseMentor('tomorrow')}>
            Until tomorrow
          </Button>
          <Button size="sm" variant="outline" onPress={() => void pauseMentor('indefinite')}>
            Until I turn it back on
          </Button>
          <Button size="sm" variant="ghost" onPress={() => set(pauseMenuOpen, false)}>
            Cancel
          </Button>
        </Row>
      </Stack>
    </Callout>
  )
}

/** The banner at the top of the panel while paused. */
export function pausedBanner(paused: PauseInfo) {
  if (!paused) {
    return null
  }
  return (
    <Callout tone="warning" title="Mentor is paused" icon="pause">
      <Stack gap="sm">
        <Text size="sm">
          {paused.indefinite ? (
            'Until you turn it back on. No AI requests are made and agent turns are not read.'
          ) : (
            <>
              Back on <RelativeTime at={paused.until ?? Date.now()} />. No AI requests until then.
            </>
          )}
        </Text>
        <Row>
          <Button size="sm" icon="play" onPress={() => void pauseMentor('resume')}>
            Resume now
          </Button>
        </Row>
      </Stack>
    </Callout>
  )
}
