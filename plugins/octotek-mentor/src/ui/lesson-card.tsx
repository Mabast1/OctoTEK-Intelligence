// One lesson: predict first, then the worked explanation, follow-ups and feedback.
import {
  Badge,
  Button,
  Callout,
  Card,
  CodeView,
  Collapsible,
  Input,
  Markdown,
  plugin,
  read,
  RelativeTime,
  Row,
  set,
  Spinner,
  Stack,
  Text,
  update
} from 'orca'
import type { Lesson } from '../core/types'
import type { MentorView } from '../protocol'
import { askErrors, revealed, questions, asking, STAGE_TONE, run, fileName } from './store'
import { visualView } from './visual-view'

export function lessonCard(lesson: Lesson, data: MentorView) {
  const isRevealed = !lesson.predict || read(revealed)[lesson.id] === true
  const worked = lesson.mode === 'worked'
  const question = read(questions)[lesson.id] ?? ''
  const isAsking = read(asking) === lesson.id
  const steps = lesson.steps
    .map((step, i) => `${i + 1}. **${step.label}.** ${step.detail}`)
    .join('\n')
  const ask = () => {
    const text = (read(questions)[lesson.id] ?? '').trim()
    if (!text) {
      return
    }
    set(asking, lesson.id)
    void run(async () => {
      try {
        const result = await plugin.request(
          'mentor.ask',
          { lessonId: lesson.id, question: text },
          { timeoutMs: 120_000 }
        )
        // Why: keep the question when nothing was answered, and say why next to it.
        update(askErrors, (all) => {
          const { [lesson.id]: _, ...rest } = all
          return result.saved ? rest : { ...rest, [lesson.id]: result.answer }
        })
        if (result.saved) {
          update(questions, (all) => ({ ...all, [lesson.id]: '' }))
        }
      } finally {
        set(asking, null)
      }
    })
  }
  return (
    <Card
      title={lesson.title}
      description={`${fileName(lesson.snippet.file)}${lesson.snippet.agent ? ` · by ${lesson.snippet.agent}` : ''}`}
    >
      <Stack gap="sm">
        <Row gap="xs" wrap>
          {lesson.concepts.map((id) => {
            const info = data.concepts[id]
            return (
              <Badge key={id} tone={info ? STAGE_TONE[info.stage] : 'neutral'}>
                {info?.name ?? id}
              </Badge>
            )
          })}
          <Text size="xs" muted>
            {worked ? 'Worked example' : 'Your turn first'} · <RelativeTime at={lesson.createdAt} />
          </Text>
        </Row>
        {lesson.predict && !isRevealed ? (
          <Callout tone="accent" title="Predict first" icon="lightbulb">
            <Stack gap="sm">
              <Markdown content={lesson.predict.question} />
              <Text size="xs" muted>
                Read the code below and answer in your head before you reveal the explanation.
              </Text>
              <Row>
                <Button
                  size="sm"
                  onPress={() => update(revealed, (all) => ({ ...all, [lesson.id]: true }))}
                >
                  I have my answer, show me
                </Button>
              </Row>
            </Stack>
          </Callout>
        ) : null}
        <CodeView
          code={lesson.snippet.code}
          language={lesson.snippet.language}
          label={lesson.snippet.file}
          lineNumbers
          maxHeight="md"
        />
        {isRevealed && lesson.visual ? visualView(lesson.visual, lesson.snippet.language) : null}
        {isRevealed ? (
          <Stack gap="xs">
            {lesson.predict ? (
              <Callout tone="neutral" title="Your prediction">
                <Markdown
                  content={`**Q:** ${lesson.predict.question}\n\n**A:** ${lesson.predict.answer}`}
                />
              </Callout>
            ) : null}
            <Collapsible title="What it does" defaultOpen={worked}>
              <Markdown content={lesson.whatItDoes} />
            </Collapsible>
            <Collapsible title="Why it is written this way" defaultOpen={worked}>
              <Markdown
                content={
                  lesson.whyThisWay +
                  (lesson.alternatives ? `\n\n**Another way:** ${lesson.alternatives}` : '')
                }
              />
            </Collapsible>
            {steps ? (
              <Collapsible
                title="Step by step"
                defaultOpen={worked}
                description={worked ? undefined : 'Try naming the steps yourself first'}
              >
                <Markdown content={steps} />
              </Collapsible>
            ) : null}
            {lesson.pitfalls.length ? (
              <Collapsible title="Watch out for">
                <Markdown content={lesson.pitfalls.map((p) => `- ${p}`).join('\n')} />
              </Collapsible>
            ) : null}
            {lesson.tryIt ? (
              <Collapsible title="Try it yourself">
                <Markdown content={lesson.tryIt} />
              </Collapsible>
            ) : null}
            <Collapsible
              title={lesson.qa.length ? `Questions (${lesson.qa.length})` : 'Ask a follow-up'}
            >
              <Stack gap="sm">
                {lesson.qa.map((qa) => (
                  <Markdown key={qa.askedAt} content={`**You:** ${qa.question}\n\n${qa.answer}`} />
                ))}
                <Input
                  label="Your question"
                  labelHidden
                  placeholder="Why not use a for loop here?"
                  value={question}
                  disabled={isAsking}
                  onChange={(value) => update(questions, (all) => ({ ...all, [lesson.id]: value }))}
                  onSubmit={ask}
                />
                <Row gap="xs">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isAsking || !question.trim()}
                    onPress={ask}
                  >
                    Ask
                  </Button>
                  {isAsking ? <Spinner label="Thinking" /> : null}
                </Row>
                {read(askErrors)[lesson.id] ? (
                  <Callout tone="warning" title="No answer yet" icon="warning">
                    <Text size="sm">{read(askErrors)[lesson.id]}</Text>
                  </Callout>
                ) : null}
              </Stack>
            </Collapsible>
          </Stack>
        ) : null}
        <Row gap="xs" wrap>
          <Button
            size="sm"
            tone="success"
            icon="check"
            variant={lesson.status === 'understood' ? 'solid' : 'outline'}
            onPress={() =>
              void run(
                async () =>
                  void (await plugin.request('mentor.setStatus', {
                    lessonId: lesson.id,
                    status: 'understood'
                  }))
              )
            }
          >
            Got it
          </Button>
          <Button
            size="sm"
            tone="warning"
            variant={lesson.status === 'confusing' ? 'solid' : 'outline'}
            tooltip="Brings this lesson's review cards back sooner"
            onPress={() =>
              void run(
                async () =>
                  void (await plugin.request('mentor.setStatus', {
                    lessonId: lesson.id,
                    status: 'confusing'
                  }))
              )
            }
          >
            Still confusing
          </Button>
          {lesson.snippet.workspaceId ? (
            <Button
              size="sm"
              variant="ghost"
              icon="file"
              onPress={() =>
                void run(async () => {
                  const result = await plugin.request('mentor.openFile', { lessonId: lesson.id })
                  return result.opened ? undefined : result.reason
                })
              }
            >
              Open file
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            icon="close"
            tooltip="Hide this lesson and drop its review cards"
            onPress={() =>
              void run(
                async () =>
                  void (await plugin.request('mentor.setStatus', {
                    lessonId: lesson.id,
                    status: 'dismissed'
                  }))
              )
            }
          >
            Dismiss
          </Button>
        </Row>
      </Stack>
    </Card>
  )
}
