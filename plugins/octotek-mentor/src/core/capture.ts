import { looksLikePatch, parseApplyPatch, parseUnifiedDiff, type ChangedCode } from './diff'

type Json = unknown

function obj(value: Json): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function filePathOf(input: Record<string, unknown>): string | undefined {
  return (
    str(input.file_path) ??
    str(input.filePath) ??
    str(input.path) ??
    str(input.file) ??
    str(input.target_file) ??
    str(input.notebook_path)
  )
}

function countLines(text: string): number {
  return text === '' ? 0 : text.split('\n').length
}

function edit(file: string, before: string, after: string): ChangedCode | null {
  if (!after.trim() || after === before) {
    return null
  }
  return {
    file,
    code: after,
    before: before.trim() ? before : undefined,
    added: countLines(after),
    removed: countLines(before)
  }
}

function findPatchText(value: unknown, depth = 0): string | null {
  if (depth > 4) {
    return null
  }
  if (typeof value === 'string') {
    return looksLikePatch(value) ? value : null
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findPatchText(item, depth + 1)
      if (found) {
        return found
      }
    }
    return null
  }
  const record = obj(value)
  if (!record) {
    return null
  }
  for (const item of Object.values(record)) {
    const found = findPatchText(item, depth + 1)
    if (found) {
      return found
    }
  }
  return null
}

/**
 * The code a finished tool call wrote, from the call's reported input. Covers Claude Code's
 * Edit, MultiEdit and Write, the similar edit/write tools of other agents, and patch-shaped
 * inputs (apply_patch, unified diffs). Anything else, such as Bash or Read, yields nothing.
 */
export function changesFromToolCall(tool: string, input: unknown): ChangedCode[] {
  const record = obj(input)
  if (!record) {
    return []
  }
  const name = tool.toLowerCase()
  if (/^(read|grep|glob|ls|list|search|webfetch|websearch|todowrite|task)/.test(name)) {
    return []
  }

  const patch = findPatchText(record)
  if (patch) {
    return looksLikePatch(patch) === 'apply-patch'
      ? parseApplyPatch(patch)
      : parseUnifiedDiff(patch)
  }

  const file = filePathOf(record)
  if (!file) {
    return []
  }

  const edits = Array.isArray(record.edits) ? record.edits : null
  if (edits) {
    return edits.flatMap((item) => {
      const e = obj(item)
      if (!e) {
        return []
      }
      const change = edit(
        file,
        str(e.old_string) ?? str(e.oldText) ?? '',
        str(e.new_string) ?? str(e.newText) ?? ''
      )
      return change ? [change] : []
    })
  }

  const newString =
    str(record.new_string) ?? str(record.newText) ?? str(record.new_str) ?? str(record.new_source)
  if (newString !== undefined) {
    const change = edit(
      file,
      str(record.old_string) ?? str(record.oldText) ?? str(record.old_str) ?? '',
      newString
    )
    return change ? [change] : []
  }

  const content =
    str(record.content) ?? str(record.file_text) ?? str(record.text) ?? str(record.contents)
  if (content !== undefined && /write|create|edit|save/.test(name)) {
    const change = edit(file, '', content)
    return change ? [{ ...change, startLine: 1 }] : []
  }
  return []
}
