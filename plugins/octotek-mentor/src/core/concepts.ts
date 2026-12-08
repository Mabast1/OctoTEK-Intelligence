// The built-in concept library: catalog lookup over the three concept lists.
export type { Concept, ConceptCategory } from './concept-types'
import type { Concept } from './concept-types'
import { GENERAL_CONCEPTS } from './concepts-general'
import { STACK_CONCEPTS } from './concepts-stack'
import { WEB_CONCEPTS } from './concepts-web'

export const CONCEPTS: readonly Concept[] = [
  ...GENERAL_CONCEPTS,
  ...WEB_CONCEPTS,
  ...STACK_CONCEPTS
]

const BY_ID = new Map(CONCEPTS.map((concept) => [concept.id, concept]))

export function conceptById(id: string): Concept | undefined {
  return BY_ID.get(id)
}

export function slugifyConcept(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}
