#!/usr/bin/env node
// OctoTEK: rewrites "Orca" (and earlier product names from brand.json) to the product name in the Markdown agents read (bundled skills, skill guides, stubs, chat visuals).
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
  // Upstream moved the guide sources here (2026-12).
  'src/cli/skills/guides',
  'src/cli/skills/stubs',
  'resources/native-chat-visuals'
]

const UPSTREAM_NAME = /(?<!GNOME )(?<!\[)\bOrca\b/g

// The product name lives in brand.json; docs that still say an earlier name (repo names and paths aside) follow it.
const brand = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'src', 'shared', 'branding', 'brand.json'), 'utf8')
)
const PRODUCT_NAME = brand.productName
// What people read: the name plus its trademark sign (Pintella™).
const PRODUCT_DISPLAY_NAME = `${brand.productName}${brand.trademark ?? ''}`
const BARE_PRODUCT_NAME = brand.trademark
  ? new RegExp(`\\b${PRODUCT_NAME}\\b(?!${brand.trademark})`, 'g')
  : null
const RENAMED_FROM = brand.previousProductNames.filter((name) => name !== PRODUCT_NAME)
const PREVIOUS_NAME =
  RENAMED_FROM.length > 0
    ? new RegExp(
        `\\b(?:${RENAMED_FROM.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b(?![./]\\w|-[A-Z])`,
        'g'
      )
    : null

// Upstream's website (onorca.dev / orca.dev) must not reach people through an agent either. Keep in step with
// PRODUCT_SITE in src/shared/branding/product-brand.ts.
const UPSTREAM_SITE_REWRITES = [
  [/https:\/\/www\.onorca\.dev\/privacy\b/g, 'https://www.octotek.io/privacy'],
  [/https:\/\/www\.onorca\.dev(?=`)/g, 'https://www.octotek.io'],
  [/`onorca\.dev`/g, '`octotek.io`'],
  [
    /Check the listing status at `https:\/\/www\.onorca\.dev\/plugins\/<owner>\/<repo>`\./g,
    'Check that the tag and the `orca-plugin` topic show on `https://github.com/<owner>/<repo>`.'
  ]
]

/** Any mention of upstream's website: what the visible-Orca audit refuses in agent docs and bundles. */
export const UPSTREAM_SITE = /\b(?:on)?orca\.dev\b/g

export function brandAgentDoc(text) {
  let branded = text.replace(UPSTREAM_NAME, PRODUCT_DISPLAY_NAME)
  if (PREVIOUS_NAME) {
    branded = branded.replace(PREVIOUS_NAME, PRODUCT_DISPLAY_NAME)
  }
  if (BARE_PRODUCT_NAME) {
    branded = branded.replace(BARE_PRODUCT_NAME, PRODUCT_DISPLAY_NAME)
  }
  for (const [pattern, replacement] of UPSTREAM_SITE_REWRITES) {
    branded = branded.replace(pattern, replacement)
  }
  // "an Orca" must not become "an Pintella".
  if (!/^[AEIOU]/i.test(PRODUCT_NAME)) {
    branded = branded.replace(new RegExp(`\\b([Aa])n (${PRODUCT_NAME})\\b`, 'g'), '$1 $2')
  }
  return branded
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
