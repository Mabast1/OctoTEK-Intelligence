import { conceptById } from './concepts'
import { detectConcepts, languageForPath, stripComments, type Detection } from './detect'
import type { ChangedCode } from './diff'
import { noveltyWeight, stageOf } from './mastery'
import type { ConceptStat, Level } from './types'

const ALWAYS_SKIP = [
  /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|Cargo\.lock|poetry\.lock|Pipfile\.lock|go\.sum|composer\.lock|Gemfile\.lock|uv\.lock)$/,
  /(^|\/)(node_modules|dist|build|out|coverage|vendor|\.next|\.nuxt|\.turbo|\.git|__pycache__|\.venv|target)\//,
  /\.(min\.(js|css)|map|snap|lock|log|png|jpe?g|gif|webp|ico|svg|pdf|zip|woff2?|ttf|mp4|mp3)$/i,
  /(^|\/)__snapshots__\//,
  /\.generated\.|(^|\/)generated\//
]

/** Languages whose changes rarely teach programming; skipped unless nothing else changed. */
const LOW_VALUE_LANGUAGES = new Set(['markdown', 'plaintext', 'json', 'toml'])

const MAX_LINES = 60

export function globToRegExp(glob: string): RegExp {
  const escaped = glob
    .trim()
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\/?/g, '\uE000')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/\uE000/g, '.*')
  return new RegExp(`(^|/)${escaped}$`)
}

export function isSkippedPath(file: string, userGlobs: readonly string[] = []): boolean {
  const path = file.replace(/\\/g, '/')
  if (ALWAYS_SKIP.some((pattern) => pattern.test(path))) {
    return true
  }
  return userGlobs.some((glob) => glob.trim() !== '' && globToRegExp(glob).test(path))
}

function meaningfulLines(code: string, language: string): number {
  return stripComments(code, language)
    .split('\n')
    .filter(
      (line) => /[A-Za-z0-9]/.test(line) && !/^\s*(import|from|use|#include|package)\b/.test(line)
    ).length
}

function squash(text: string): string {
  return text.replace(/\s+/g, '').replace(/[;,]+/g, '')
}

export type Candidate = {
  change: ChangedCode
  language: string
  detections: Detection[]
  score: number
}

/** Cuts long code to a window around where its concepts are densest. */
export function windowCode(
  code: string,
  focusLine: number,
  max = MAX_LINES
): { code: string; offset: number } {
  const lines = code.split('\n')
  if (lines.length <= max) {
    return { code, offset: 0 }
  }
  const start = Math.max(0, Math.min(lines.length - max, focusLine - 1 - Math.floor(max / 3)))
  return { code: lines.slice(start, start + max).join('\n'), offset: start }
}

function goalBonus(goals: string, language: string, detections: Detection[]): number {
  const text = goals.toLowerCase()
  if (!text.trim()) {
    return 0
  }
  let bonus = 0
  if (text.includes(language)) {
    bonus += 1
  }
  for (const detection of detections) {
    const concept = conceptById(detection.id)
    if (!concept) {
      continue
    }
    const words = [concept.name, concept.category, concept.id.replace(/-/g, ' ')]
    if (words.some((word) => text.includes(word.toLowerCase().replace(/[`()]/g, '')))) {
      bonus += 3
    }
  }
  return bonus
}

/**
 * Ranks the changes of one agent turn by how much they can teach this learner: code over config,
 * concepts they are still learning over ones they know, a readable size over one-liners and walls.
 */
export function rankChanges(
  changes: readonly ChangedCode[],
  options: {
    concepts: Record<string, ConceptStat>
    level: Level
    goals?: string
    skipGlobs?: readonly string[]
  }
): Candidate[] {
  const candidates: Candidate[] = []
  for (const change of changes) {
    if (isSkippedPath(change.file, options.skipGlobs)) {
      continue
    }
    if (change.before !== undefined && squash(change.before) === squash(change.code)) {
      continue
    }
    const language = languageForPath(change.file)
    const meaningful = meaningfulLines(change.code, language)
    if (meaningful < 2) {
      continue
    }
    const detections = detectConcepts(change.code, language)
    let score = 0
    for (const detection of detections.slice(0, 6)) {
      score +=
        noveltyWeight(stageOf(options.concepts[detection.id], options.level)) *
        Math.min(detection.hits, 3)
    }
    if (meaningful >= 4 && meaningful <= 40) {
      score += 2
    } else if (meaningful > 120) {
      score -= 2
    }
    if (LOW_VALUE_LANGUAGES.has(language)) {
      score -= 6
    }
    if (/\.(test|spec)\.|(^|\/)tests?\//.test(change.file)) {
      score -= 0.5
    }
    score += goalBonus(options.goals ?? '', language, detections)
    candidates.push({ change, language, detections, score })
  }
  return candidates.sort((a, b) => b.score - a.score)
}

/** The best few, at most one per file, never ones that teach nothing. */
export function pickChanges(candidates: readonly Candidate[], count: number): Candidate[] {
  const picked: Candidate[] = []
  const files = new Set<string>()
  for (const candidate of candidates) {
    if (picked.length >= count) {
      break
    }
    if (candidate.score <= 0 || files.has(candidate.change.file)) {
      continue
    }
    files.add(candidate.change.file)
    picked.push(candidate)
  }
  return picked
}
