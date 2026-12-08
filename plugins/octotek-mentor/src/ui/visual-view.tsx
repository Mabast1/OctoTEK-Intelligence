// Draws a lesson's or tutor answer's visual from panel components: a step-by-step trace, a flowchart of
// bordered boxes, or two code panes. Words sit next to what they explain; nothing decorative.
import { Badge, Box, CodeView, Markdown, Row, Stack, Text } from 'orca'
import { layoutFlow, type FlowRow, type Visual } from '../core/visual'

function traceView(visual: Extract<Visual, { kind: 'trace' }>) {
  // Rows of wrapped text, not a Table: a narrow sidebar would cut each step to a few words.
  return (
    <Stack gap="xs">
      {visual.rows.map((row) => (
        <Row key={row.step} gap="sm" align="start">
          <Badge tone="neutral">{String(row.step)}</Badge>
          <Stack gap="xs">
            <Markdown content={row.line ? `*Line ${row.line}:* ${row.what}` : row.what} />
            {row.values ? <Markdown content={`\`${row.values.replace(/`/g, '')}\``} /> : null}
          </Stack>
        </Row>
      ))}
    </Stack>
  )
}

function flowNode(row: FlowRow, index: number) {
  const tone = row.kind === 'decision' ? 'accent' : row.kind === 'end' ? 'success' : true
  const label = `${index + 1}. ${row.kind === 'decision' ? `◇ ${row.label}` : row.label}`
  return (
    <Stack key={row.id} gap="xs" align="center">
      <Box border={tone} radius="md" paddingX="md" paddingY="xs" maxWidth="90%">
        <Text size="sm" weight={row.kind === 'decision' ? 'semibold' : 'regular'}>
          {label}
        </Text>
      </Box>
      {row.branches.length ? (
        <Row gap="xs" wrap justify="center">
          {row.branches.map((branch, i) => (
            <Badge key={`${row.id}-${i}`} tone={row.kind === 'decision' ? 'accent' : 'neutral'}>
              {`${branch.label ? `${branch.label} ` : ''}→ step ${branch.step}`}
            </Badge>
          ))}
        </Row>
      ) : null}
      {row.continues ? (
        <Text size="sm" muted>
          ↓
        </Text>
      ) : null}
    </Stack>
  )
}

function flowView(visual: Extract<Visual, { kind: 'flow' }>) {
  return <Stack gap="xs">{layoutFlow(visual.nodes, visual.edges).map(flowNode)}</Stack>
}

function compareView(visual: Extract<Visual, { kind: 'compare' }>, language?: string) {
  return (
    <Stack gap="sm">
      {[visual.left, visual.right].map((pane, i) => (
        <CodeView
          key={i}
          code={pane.code}
          language={pane.language ?? language}
          label={pane.label}
          maxHeight="sm"
        />
      ))}
    </Stack>
  )
}

/** The visual with its title; `language` colours code that names none. */
export function visualView(visual: Visual, language?: string) {
  const body =
    visual.kind === 'trace'
      ? traceView(visual)
      : visual.kind === 'flow'
        ? flowView(visual)
        : compareView(visual, language)
  const caption =
    visual.title ??
    (visual.kind === 'trace'
      ? 'Step by step'
      : visual.kind === 'flow'
        ? 'How it flows'
        : 'Side by side')
  return (
    <Stack gap="xs">
      <Text size="xs" weight="semibold" muted>
        {caption}
      </Text>
      {body}
    </Stack>
  )
}
