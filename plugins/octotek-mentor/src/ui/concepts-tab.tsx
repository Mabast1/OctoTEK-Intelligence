// The concept glossary with how well the learner knows each one; a row opens its concept page.
import { EmptyState, read, Spinner, Stack, Table, Text } from 'orca'
import { conceptPageView } from './concept-page'
import { conceptPage, concepts, openConcept, selectedConcept, STAGE_LABEL } from './store'

export function conceptsTab() {
  if (read(selectedConcept)) {
    return conceptPageView(read(conceptPage))
  }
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
        selected={[]}
        onSelectionChange={({ keys }) => void openConcept(keys[0] ?? null)}
        onRowAction={({ key }) => void openConcept(key)}
        maxHeight="md"
      />
      <Text size="sm" muted>
        Open a concept to see it explained, where you met it, and to ask the tutor or take a quiz.
      </Text>
    </Stack>
  )
}
