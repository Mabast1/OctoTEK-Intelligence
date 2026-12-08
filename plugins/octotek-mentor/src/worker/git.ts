// Fallback for agents that do not report their edits: read the working tree's changes with git.
import { execFile } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { parseUnifiedDiff, type ChangedCode } from '../core/diff'

const MAX_BUFFER = 8 * 1024 * 1024
const MAX_UNTRACKED = 20
const MAX_UNTRACKED_BYTES = 200 * 1024

function git(cwd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'git',
      args,
      { cwd, maxBuffer: MAX_BUFFER, timeout: 15_000, windowsHide: true },
      (error, stdout) => {
        if (error) {
          reject(error)
        } else {
          resolve(stdout)
        }
      }
    )
  })
}

/** Workspaces on SSH, WSL or a paired runtime are not on this disk; leave those alone. */
export function isLocalPath(path: string, hostId: string | null): boolean {
  if (hostId !== null && hostId !== 'local') {
    return false
  }
  return !/^(\\\\wsl(\.localhost)?[\\$]|\/\/wsl\.localhost\/)/i.test(path)
}

/** Everything that differs from HEAD, tracked and untracked, as changed code. */
export async function workingTreeChanges(cwd: string): Promise<ChangedCode[]> {
  const diff = await git(cwd, [
    '-c',
    'core.quotepath=off',
    'diff',
    'HEAD',
    '--no-color',
    '--no-ext-diff',
    '--unified=3'
  ])
  const changes = parseUnifiedDiff(diff)
  const untracked = (await git(cwd, ['ls-files', '--others', '--exclude-standard', '-z']))
    .split('\0')
    .filter(Boolean)
    .slice(0, MAX_UNTRACKED)
  for (const file of untracked) {
    try {
      const full = join(cwd, file)
      if ((await stat(full)).size > MAX_UNTRACKED_BYTES) {
        continue
      }
      const text = await readFile(full, 'utf8')
      if (text.includes('\0')) {
        continue
      }
      changes.push({ file, code: text, startLine: 1, added: text.split('\n').length, removed: 0 })
    } catch {
      // A file that vanished or cannot be read is simply skipped.
    }
  }
  return changes
}
