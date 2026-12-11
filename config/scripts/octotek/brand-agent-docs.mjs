#!/usr/bin/env node
// OctoTEK: rewrites "Orca" to "OctoTEK" in the Markdown agents read (bundled skills, skill guides, stubs, chat visuals).
// Re-run after merging upstream: `node config/scripts/octotek/brand-agent-docs.mjs --write`, then regenerate
// the skill bundles. `--check` (used by the visible-Orca audit) fails when any file still needs rewriting.
// Kept as-is: the `orca` command, ORCA placeholders and ORCA_* names, identifiers such as OrcaEvents,
// the GNOME Orca screen reader, and [Orca …] labels the app itself prints and code matches.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..')
export const AGENT_DOC_ROOTS = [
  'skills',
  'skill-guides',
  'skill-stubs',
  'resources/native-chat-visuals'
]

const UPSTREAM_NAME = /(?<!GNOME )(?<!\[)\bOrca\b/g

export function brandAgentDoc(text) {
  return text.replace(UPSTREAM_NAME, 'OctoTEK')
}

export function listAgentDocs(root = repoRoot) {
  const files = []
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (entry.name.endsWith('.md') || entry.name === 'plugin.json') {
        files.push(full)
      }
    }
  }
  for (const name of AGENT_DOC_ROOTS) {
    const dir = path.join(root, name)
    if (fs.existsSync(dir)) {
      walk(dir)
    }
  }
  return files.sort()
}

function main() {
  const write = process.argv.includes('--write')
  const stale = []
  for (const file of listAgentDocs()) {
    const text = fs.readFileSync(file, 'utf8')
    const branded = brandAgentDoc(text)
    if (branded !== text) {
      stale.push(path.relative(repoRoot, file))
      if (write) {
        fs.writeFileSync(file, branded)
      }
    }
  }
  if (write) {
    console.log(`Branded ${stale.length} agent doc(s).`)
    return
  }
  if (stale.length > 0) {
    console.error(
      `These agent docs still say "Orca":\n${stale.join('\n')}\nRun node config/scripts/octotek/brand-agent-docs.mjs --write.`
    )
    process.exitCode = 1
  }
}

if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) {
  main()
}
