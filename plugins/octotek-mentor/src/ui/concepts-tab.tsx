// The concept glossary with how well the learner knows each one.
import { Card, EmptyState, Markdown, Progress, read, set, Spinner, Stack, Table, Text } from 'orca'
import { concepts, selectedConcept, STAGE_LABEL } from './store'

export function conceptsTab() {
  const rows = read(concepts)
  if (!rows) {
    return <Spinner label="Loading concepts" />
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        icon="book"
        title="No concepts yet"
        description="Every lesson adds the ideas it uses to this glossary, with how well you know each one."
      />
    )
  }
  const selected = rows.find((row) => row.id === read(selectedConcept))
  return (
    <Stack gap="md">
      <Table
        label="Concepts"
        columns={[
          { key: 'name', label: 'Concept' },
          { key: 'stage', label: 'Stage', width: 'sm' },
          { key: 'mastery', label: 'Known', width: 'xs', align: 'end' },
          { key: 'seen', label: 'Seen', width: 'xs', align: 'end', hideBelow: 'sm' },
          { key: 'last', label: 'Last seen', width: 'sm', hideBelow: 'md' }
        ]}
        rows={rows.map((row) => ({
          key: row.id,
          cells: {
            name: row.name,
            stage: STAGE_LABEL[row.stage],
            mastery: `${Math.round(row.mastery * 100)}%`,
            seen: row.seen,
            last: { type: 'relative', at: row.lastSeen }
          }
        }))}
        selectionMode="single"
        selected={selected ? [selected.id] : []}
        onSelectionChange={({ keys }) => set(selectedConcept, keys[0] ?? null)}
        maxHeight="md"
      />
      {selected ? (
        <Card
          title={selected.name}
          description={`${selected.category} · ${STAGE_LABEL[selected.stage]} · in ${selected.lessonIds.length} lesson${selected.lessonIds.length === 1 ? '' : 's'}`}
        >
          <Stack gap="sm">
            <Progress label="How well you know it" value={Math.round(selected.mastery * 100)} />
            {selected.summary ? <Markdown content={selected.summary} /> : null}
            {selected.why ? <Markdown content={`**Why it is used:** ${selected.why}`} /> : null}
            {selected.pitfall ? <Markdown content={`**Watch out:** ${selected.pitfall}`} /> : null}
          </Stack>
        </Card>
      ) : (
        <Text size="sm" muted>
          Select a concept to see what it is, why it is used, and the usual mistake.
        </Text>
      )}
    </Stack>
  )
}
