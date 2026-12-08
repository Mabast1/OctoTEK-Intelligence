// The built-in concept library. Detection is offline and cheap, so tags and the glossary work even
// with no AI provider; the AI can add concepts that are not listed here.

export type ConceptCategory =
  | 'Async'
  | 'Errors'
  | 'Functions'
  | 'Data'
  | 'Types'
  | 'Objects'
  | 'React'
  | 'Testing'
  | 'Databases'
  | 'Web'
  | 'Python'
  | 'Go'
  | 'Rust'
  | 'Shell'
  | 'CSS'
  | 'Security'
  | 'Design'

export type Concept = {
  id: string
  name: string
  category: ConceptCategory
  summary: string
  why: string
  pitfall: string
  /** Language ids the patterns apply to; empty means any. */
  languages: string[]
  patterns: RegExp[]
}
