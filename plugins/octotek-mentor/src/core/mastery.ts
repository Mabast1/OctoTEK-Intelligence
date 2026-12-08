import type { ConceptStat, Level, LessonMode } from './types'

export type Stage = 'new' | 'learning' | 'familiar' | 'mastered'

/**
 * 0..1 estimate of how well a concept is known: exposure counts a little, successful recall in
 * reviews counts most (retrieval is the evidence of learning, seeing is not), "confusing" lowers it.
 */
export function masteryOf(stat: ConceptStat | undefined): number {
  if (!stat) {
    return 0
  }
  const exposure = Math.min(stat.seen, 4) / 4
  const retention = (stat.correct + 1) / (stat.reviews + 2)
  const confidence = Math.min(stat.reviews, 6) / 6
  const penalty = Math.min(stat.confusing, 3) * 0.08
  const score = 0.25 * exposure + 0.75 * retention * confidence - penalty
  return Math.max(0, Math.min(1, score))
}

const THRESHOLDS: Record<Level, { learning: number; familiar: number; mastered: number }> = {
  beginner: { learning: 0.15, familiar: 0.55, mastered: 0.85 },
  intermediate: { learning: 0.1, familiar: 0.45, mastered: 0.75 },
  advanced: { learning: 0.05, familiar: 0.3, mastered: 0.6 }
}

export function stageOf(stat: ConceptStat | undefined, level: Level): Stage {
  const m = masteryOf(stat)
  const t = THRESHOLDS[level]
  if (m >= t.mastered) {
    return 'mastered'
  }
  if (m >= t.familiar) {
    return 'familiar'
  }
  if (m >= t.learning || (stat?.seen ?? 0) > 0) {
    return 'learning'
  }
  return 'new'
}

/**
 * Worked examples help novices most and get in the way once a learner knows the material
 * (the expertise reversal effect), so support fades as the lesson's concepts become familiar.
 */
export function modeFor(stages: Stage[], level: Level): LessonMode {
  if (stages.length === 0) {
    return level === 'advanced' ? 'faded' : 'worked'
  }
  const unknown = stages.filter((s) => s === 'new' || s === 'learning').length
  if (level === 'beginner') {
    return unknown > 0 ? 'worked' : 'faded'
  }
  return unknown >= Math.ceil(stages.length / 2) ? 'worked' : 'faded'
}

/** How much a concept is worth teaching now: new ones most, mastered ones barely. */
export function noveltyWeight(stage: Stage): number {
  switch (stage) {
    case 'new':
      return 3
    case 'learning':
      return 2
    case 'familiar':
      return 1
    case 'mastered':
      return 0.15
  }
}
