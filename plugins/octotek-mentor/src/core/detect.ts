import { CONCEPTS, type Concept } from './concepts'

const EXTENSIONS: Record<string, string> = {
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  tsx: 'tsx',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'jsx',
  py: 'python',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  swift: 'swift',
  cs: 'csharp',
  rb: 'ruby',
  php: 'php',
  sql: 'sql',
  sh: 'shell',
  bash: 'shell',
  zsh: 'shell',
  css: 'css',
  scss: 'scss',
  html: 'html',
  vue: 'vue',
  svelte: 'svelte',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'toml',
  md: 'markdown',
  mdx: 'markdown'
}

export function languageForPath(path: string): string {
  const name = path.split(/[\\/]/).pop() ?? path
  if (/^Dockerfile/i.test(name)) {
    return 'dockerfile'
  }
  const ext = name.includes('.') ? name.split('.').pop()?.toLowerCase() : undefined
  return (ext && EXTENSIONS[ext]) || 'plaintext'
}

export type Detection = { id: string; hits: number; firstLine: number }

function appliesTo(concept: Concept, language: string): boolean {
  return concept.languages.length === 0 || concept.languages.includes(language)
}

function lineOf(code: string, index: number): number {
  let line = 1
  for (let i = 0; i < index && i < code.length; i++) {
    if (code.charCodeAt(i) === 10) {
      line++
    }
  }
  return line
}

const DEFINITION = [
  /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g,
  /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g,
  /\bdef\s+([A-Za-z_]\w*)\s*\(/g,
  /\bfn\s+([A-Za-z_]\w*)\s*[<(]/g,
  /\bfunc\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)\s*\(/g
]

/** A function that calls itself by name somewhere after its definition. */
function detectRecursion(code: string): number | null {
  for (const pattern of DEFINITION) {
    for (const match of code.matchAll(pattern)) {
      const name = match[1]
      if (!name || match.index === undefined) {
        continue
      }
      const rest = code.slice(match.index + match[0].length)
      const call = new RegExp(`(^|[^\\w$.])${name.replace(/\$/g, '\\$')}\\s*\\(`)
      if (call.test(rest)) {
        return lineOf(code, match.index)
      }
    }
  }
  return null
}

/** Concepts the code uses, most frequent first. Comments are ignored so prose does not count. */
export function detectConcepts(code: string, language: string): Detection[] {
  const source = stripComments(code, language)
  const found: Detection[] = []
  for (const concept of CONCEPTS) {
    if (!appliesTo(concept, language) || concept.patterns.length === 0) {
      continue
    }
    let hits = 0
    let first = Number.POSITIVE_INFINITY
    for (const pattern of concept.patterns) {
      const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`
      for (const match of source.matchAll(new RegExp(pattern.source, flags))) {
        hits++
        if (match.index !== undefined) {
          first = Math.min(first, lineOf(source, match.index))
        }
        if (hits > 50) {
          break
        }
      }
    }
    if (hits > 0) {
      found.push({ id: concept.id, hits, firstLine: first })
    }
  }
  const recursion = detectRecursion(source)
  if (recursion !== null) {
    found.push({ id: 'recursion', hits: 1, firstLine: recursion })
  }
  return found.sort((a, b) => b.hits - a.hits || a.firstLine - b.firstLine)
}

/** Blanks out comments but keeps line breaks, so line numbers still match the original code. */
export function stripComments(code: string, language: string): string {
  const blank = (text: string) => text.replace(/[^\n]/g, ' ')
  if (language === 'python' || language === 'shell' || language === 'yaml' || language === 'ruby') {
    return code.replace(/(^|\s)#[^\n]*/g, (m) => blank(m))
  }
  if (language === 'markdown' || language === 'plaintext' || language === 'json') {
    return code
  }
  return code
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, (m, lead: string) => lead + blank(m.slice(lead.length)))
}
