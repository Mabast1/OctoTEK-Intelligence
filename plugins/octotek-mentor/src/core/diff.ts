// Turns patches into the code each change added. Handles `git diff` output and the
// `*** Begin Patch` format some agents (Codex) use for their edit tool.

export type ChangedCode = {
  file: string
  /** The new side of the change: added lines plus the unchanged lines between them. */
  code: string
  /** The removed side, when there was one. */
  before?: string
  /** 1-based line of `code` in the new file, when the patch says. */
  startLine?: number
  added: number
  removed: number
}

type Hunk = { file: string; start?: number; lines: string[] }

function finish(hunk: Hunk | null, out: ChangedCode[]): void {
  if (!hunk) {
    return
  }
  const after: string[] = []
  const before: string[] = []
  let added = 0
  let removed = 0
  for (const line of hunk.lines) {
    const mark = line[0]
    const text = line.slice(1)
    if (mark === '+') {
      after.push(text)
      added++
    } else if (mark === '-') {
      before.push(text)
      removed++
    } else if (mark === ' ' || line === '') {
      after.push(text)
      before.push(text)
    }
  }
  if (added === 0) {
    return
  }
  const trimmedAfter = trimContext(hunk.lines, after)
  out.push({
    file: hunk.file,
    code: trimmedAfter,
    before: removed > 0 ? before.join('\n') : undefined,
    startLine: hunk.start,
    added,
    removed
  })
}

/** Drops unchanged context lines that sit before the first or after the last added line, past 2. */
function trimContext(lines: string[], after: string[]): string {
  const newSide = lines.filter((line) => line[0] !== '-')
  const firstAdded = newSide.findIndex((line) => line[0] === '+')
  let lastAdded = -1
  newSide.forEach((line, index) => {
    if (line[0] === '+') {
      lastAdded = index
    }
  })
  const from = Math.max(0, firstAdded - 2)
  const to = Math.min(after.length, lastAdded + 3)
  return after.slice(from, to).join('\n')
}

function cleanPath(raw: string): string {
  const path =
    raw
      .trim()
      .replace(/^"(.*)"$/, '$1')
      .split('\t')[0] ?? ''
  return path.replace(/^[ab]\//, '')
}

/** Parses `git diff` style unified diffs. */
export function parseUnifiedDiff(text: string): ChangedCode[] {
  const out: ChangedCode[] = []
  let file: string | null = null
  let hunk: Hunk | null = null
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('diff --git ')) {
      finish(hunk, out)
      hunk = null
      file = null
      continue
    }
    if (line.startsWith('+++ ')) {
      finish(hunk, out)
      hunk = null
      const target = cleanPath(line.slice(4))
      file = target === '/dev/null' ? null : target
      continue
    }
    if (line.startsWith('--- ') && !hunk) {
      continue
    }
    const header = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line)
    if (header) {
      finish(hunk, out)
      hunk = file ? { file, start: Number(header[1]), lines: [] } : null
      continue
    }
    if (line.startsWith('\\ No newline')) {
      continue
    }
    if (hunk && /^[ +-]/.test(line)) {
      hunk.lines.push(line)
    } else if (hunk && line === '') {
      hunk.lines.push(' ')
    }
  }
  finish(hunk, out)
  return out
}

/** Parses the `*** Begin Patch` format: `*** Add File:`, `*** Update File:` and `@@` sections. */
export function parseApplyPatch(text: string): ChangedCode[] {
  const out: ChangedCode[] = []
  let file: string | null = null
  let hunk: Hunk | null = null
  let adding = false
  for (const line of text.split(/\r?\n/)) {
    const marker = /^\*\*\* (Add|Update|Delete) File: (.+)$/.exec(line)
    if (marker) {
      finish(hunk, out)
      file = marker[1] === 'Delete' ? null : (marker[2] ?? '').trim()
      adding = marker[1] === 'Add'
      hunk = file ? { file, start: adding ? 1 : undefined, lines: [] } : null
      continue
    }
    if (line.startsWith('*** ')) {
      if (line.startsWith('*** Move to: ') && hunk) {
        hunk.file = line.slice(13).trim()
      }
      continue
    }
    if (line.startsWith('@@')) {
      finish(hunk, out)
      hunk = file ? { file, lines: [] } : null
      continue
    }
    if (!hunk) {
      continue
    }
    if (adding) {
      hunk.lines.push(line.startsWith('+') ? line : `+${line}`)
    } else if (/^[ +-]/.test(line)) {
      hunk.lines.push(line)
    }
  }
  finish(hunk, out)
  return out
}

export function looksLikePatch(text: string): 'unified' | 'apply-patch' | null {
  if (/^\*\*\* Begin Patch/m.test(text) || /^\*\*\* (Add|Update) File: /m.test(text)) {
    return 'apply-patch'
  }
  if (/^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/m.test(text) && /^\+\+\+ /m.test(text)) {
    return 'unified'
  }
  return null
}

/** A stable key for a change, used to tell new hunks from ones that were already there. */
export function changeKey(change: Pick<ChangedCode, 'file' | 'code'>): string {
  let hash = 2166136261
  const text = `${change.file}\n${change.code}`
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}
