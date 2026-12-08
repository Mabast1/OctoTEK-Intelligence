// Draws a lesson's or tutor answer's visual from panel components: a trace table, a flowchart of
// bordered boxes, or two code panes. Words sit next to what they explain; nothing decorative.
import { Badge, Box, CodeView, Row, Stack, Table, Text } from 'orca'
import { layoutFlow, type FlowRow, type Visual } from '../core/visual'

function traceView(visual: Extract<Visual, { kind: 'trace' }>) {
  return (
    <Table
      label={visual.title ?? 'Step by step'}
      columns={[
        { key: 'step', label: 'Step', width: 'xs', align: 'end' },
        { key: 'line', label: 'Line', width: 'xs', hideBelow: 'sm' },
        { key: 'what', label: 'What happens', minWidth: 'md' },
        { key: 'values', label: 'Values', width: 'md' }
      ]}
      rows={visual.rows.map((row) => ({
        key: String(row.step),
        cells: { step: row.step, line: row.line, what: row.what, values: row.values }
      }))}
      maxHeight="md"
    />
  )
}

function flowNode(row: FlowRow) {
  const tone = row.kind === 'decision' ? 'accent' : row.kind === 'end' ? 'success' : true
  return (
    <Stack key={row.id} gap="xs" align="center">
      <Box border={tone} radius="md" paddingX="md" paddingY="xs" maxWidth="90%">
        <Text size="sm" weight={row.kind === 'decision' ? 'semibold' : 'regular'}>
          {row.kind === 'decision' ? `◇ ${row.label}` : row.label}
        </Text>
      </Box>
      {row.branches.length ? (
        <Row gap="xs" wrap justify="center">
          {row.branches.map((branch, i) => (
            <Badge key={`${row.id}-${i}`} tone={row.kind === 'decision' ? 'accent' : 'neutral'}>
              {`${branch.label ? `${branch.label} ` : ''}→ ${branch.to}`}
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
