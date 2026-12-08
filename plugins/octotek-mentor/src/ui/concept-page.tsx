// One concept's page: the idea, a picture of it, where the learner met it, their progress, and
// the tutor.
import {
  Badge,
  Button,
  Card,
  CodeView,
  KeyValue,
  Markdown,
  Progress,
  RelativeTime,
  Row,
  Spinner,
  Stack,
  Text
} from 'orca'
import type { ConceptPage } from '../protocol'
import { fileName, openConcept, openLesson, STAGE_LABEL, STAGE_TONE } from './store'
import { tutorChat } from './tutor-chat'
import { visualView } from './visual-view'

function snippetPreview(code: string): string {
  const lines = code.split('\n')
  return lines.length > 12 ? `${lines.slice(0, 12).join('\n')}\n…` : code
}

export function conceptPageView(page: ConceptPage | null) {
  if (!page) {
    return <Spinner label="Loading the concept" />
  }
  const { row } = page
  const reviewText =
    page.nextReviewAt === null ? 'No cards yet' : page.nextReviewAt <= Date.now() ? 'Due now' : null
  return (
    <Stack gap="md">
      <Row justify="between" align="center">
        <Button size="sm" variant="ghost" icon="collapse" onPress={() => void openConcept(null)}>
          All concepts
        </Button>
        <Row gap="xs">
          <Badge tone={STAGE_TONE[row.stage]}>{STAGE_LABEL[row.stage]}</Badge>
          <Badge>{row.category}</Badge>
        </Row>
      </Row>
      <Card title={row.name} description="The idea">
        <Stack gap="sm">
          {row.summary ? <Markdown content={row.summary} /> : null}
          {row.why ? <Markdown content={`**Why it is used:** ${row.why}`} /> : null}
          {row.pitfall ? <Markdown content={`**Watch out:** ${row.pitfall}`} /> : null}
          {page.visual ? visualView(page.visual) : null}
        </Stack>
      </Card>
      <Card title="Your progress">
        <Stack gap="sm">
          <Progress label="How well you know it" value={Math.round(row.mastery * 100)} />
          <KeyValue
            items={[
              { label: 'Seen in lessons', value: row.seen },
              { label: 'Review cards', value: page.cardCount },
              { label: 'Reviews done', value: row.reviews }
            ]}
          />
          {reviewText ? (
            <Text size="sm" muted>
              {`Next review: ${reviewText}`}
            </Text>
          ) : (
            <Text size="sm" muted>
              Next review <RelativeTime at={page.nextReviewAt ?? Date.now()} />
            </Text>
          )}
        </Stack>
      </Card>
      <Card title="Where you have seen it" description="In code your agents wrote">
        {page.lessons.length === 0 ? (
          <Text size="sm" muted>
            No lessons use it right now.
          </Text>
        ) : (
          <Stack gap="md">
            {page.lessons.map((lesson) => (
              <Stack key={lesson.id} gap="xs">
                <Row justify="between" align="center">
                  <Text size="sm" weight="medium" truncate>
                    {lesson.title}
                  </Text>
                  <Button size="xs" variant="ghost" onPress={() => openLesson(lesson)}>
                    Open lesson
                  </Button>
                </Row>
                <CodeView
                  code={snippetPreview(lesson.snippet.code)}
                  language={lesson.snippet.language}
                  label={fileName(lesson.snippet.file)}
                  maxHeight="sm"
                />
              </Stack>
            ))}
          </Stack>
        )}
      </Card>
      <Card title="Ask the tutor" description="Questions, examples, pictures and quizzes">
        {tutorChat(page)}
      </Card>
    </Stack>
  )
}
