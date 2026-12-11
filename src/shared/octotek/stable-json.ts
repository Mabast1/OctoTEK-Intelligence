// OctoTEK: JSON with object keys in sorted order, for comparing synced values.
// The account copy lives in Postgres jsonb, which reorders object keys, so plain JSON.stringify
// would call two equal values different and keep re-sending them.

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeys)
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    const sorted: Record<string, unknown> = {}
    for (const key of Object.keys(record).sort()) {
      if (record[key] !== undefined) {
        sorted[key] = sortKeys(record[key])
      }
    }
    return sorted
  }
  return value
}

/** Same as JSON.stringify, except object keys come out sorted, so key order never matters. */
export function stableJson(value: unknown): string | undefined {
  return JSON.stringify(sortKeys(value))
}

/** Whether two JSON-like values are equal, whatever order their object keys are in. */
export function sameJson(a: unknown, b: unknown): boolean {
  return stableJson(a) === stableJson(b)
}
