import { DEFAULT_SETTINGS, type MentorSettings } from '../core/types'

let idCounter = 0

export function newId(prefix: string): string {
  idCounter = (idCounter + 1) % 1_000_000
  const time = Date.now().toString(36)
  return `${prefix}_${time}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

const PROVIDERS = new Set(['claude-cli', 'anthropic-api', 'custom-command', 'offline'])
const LEVELS = new Set(['beginner', 'intermediate', 'advanced'])

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)))
}

/** The person's settings with anything missing or out of range replaced by its default. */
export function readSettings(raw: Record<string, unknown>): MentorSettings {
  const pick = <K extends keyof MentorSettings>(key: K, valid: (v: unknown) => boolean) =>
    (valid(raw[key]) ? raw[key] : DEFAULT_SETTINGS[key]) as MentorSettings[K]
  const isString = (v: unknown) => typeof v === 'string'
  const isBoolean = (v: unknown) => typeof v === 'boolean'
  const isNumber = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
  return {
    enabled: pick('enabled', isBoolean),
    level: pick('level', (v) => LEVELS.has(v as string)),
    provider: pick('provider', (v) => PROVIDERS.has(v as string)),
    model: pick('model', isString),
    customCommand: pick('customCommand', isString),
    lessonsPerTurn: clamp(pick('lessonsPerTurn', isNumber), 0, 3),
    dailyLessonCap: clamp(pick('dailyLessonCap', isNumber), 0, 50),
    dailyAiUses: clamp(pick('dailyAiUses', isNumber), 0, 200),
    learningGoals: pick('learningGoals', isString),
    notify: pick('notify', isBoolean),
    gitFallback: pick('gitFallback', isBoolean),
    skipPaths: pick('skipPaths', isString)
  }
}
