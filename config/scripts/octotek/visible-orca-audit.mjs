#!/usr/bin/env node
// OctoTEK: fails when new "Orca" text that people or agents can see appears.
//
// 1. Agent docs (skills, guides, stubs, chat visuals) must not say Orca or link onorca.dev/orca.dev (see brand-agent-docs.mjs).
// 2. The generated skill bundles the app ships must not say Orca either.
// 3. Source strings that mention Orca and reach the screen or an agent without passing through a branding
//    point (t(), translate(), translateMain(), brand*()) are counted per file against
//    config/scripts/octotek/visible-orca-baseline.json. The runtime catches most of them (the renderer's
//    visible-text net, CLI help/errors/messages, native dialogs), so the baseline is the reviewed list of
//    what is left; a file whose count grows, or a new file, fails until someone brands the new string or
//    reviews it and runs `node config/scripts/octotek/visible-orca-audit.mjs --update`.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import ts from 'typescript-api'
import { brandAgentDoc, listAgentDocs, UPSTREAM_SITE } from './brand-agent-docs.mjs'

const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..')
const BASELINE_PATH = path.join(
  repoRoot,
  'config',
  'scripts',
  'octotek',
  'visible-orca-baseline.json'
)
const GENERATED_BUNDLES = [
  'src/cli/skills/bundled-skill-guides.ts',
  'src/main/skills/bundled-skill-install/bundled-skill-sources.ts'
]
// Kept on purpose: the GNOME Orca screen reader and [Orca …] labels code matches.
const VISIBLE_UPSTREAM_NAME = /(GNOME |\[)?\bOrca\b/g
const BRANDING_CALLEE = /^(t|translate\w*|i18n\.t|\w+\.t|deps\.translate|brand\w*)$/
const LOG_CALLEE = /^(console\.\w+|\w*[Ll]og(ger)?\.\w+|log|deps\.log|logger\.\w+)$/
const NOT_SHIPPED =
  /(\.(test|spec|fixture|stories|test-fixture)\.tsx?$|__fixtures__|\/testing\/|\/fixtures?\/|\.d\.ts$|\/(bot-automation-eval|bot-orchestration-eval)\/)/

function countVisible(text) {
  let count = 0
  for (const match of text.matchAll(VISIBLE_UPSTREAM_NAME)) {
    if (!match[1]) {
      count += 1
    }
  }
  // Upstream's website (onorca.dev, orca.dev) counts too: people must not be sent there.
  return count + (text.match(UPSTREAM_SITE)?.length ?? 0)
}

export function staleAgentDocs() {
  return listAgentDocs(repoRoot)
    .filter((file) => {
      const text = fs.readFileSync(file, 'utf8')
      return brandAgentDoc(text) !== text || (text.match(UPSTREAM_SITE)?.length ?? 0) > 0
    })
    .map((file) => path.relative(repoRoot, file))
}

export function unbrandedGeneratedBundles() {
  return GENERATED_BUNDLES.filter(
    (file) => countVisible(fs.readFileSync(path.join(repoRoot, file), 'utf8')) > 0
  )
}

function enclosingCallee(node, sourceFile) {
  let parent = node.parent
  while (
    parent &&
    (ts.isTemplateSpan(parent) ||
      ts.isTemplateExpression(parent) ||
      ts.isParenthesizedExpression(parent) ||
      ts.isBinaryExpression(parent) ||
      ts.isConditionalExpression(parent) ||
      ts.isArrayLiteralExpression(parent))
  ) {
    parent = parent.parent
  }
  return parent && ts.isCallExpression(parent)
    ? parent.expression.getText(sourceFile).replace(/\s+/g, '')
    : ''
}

function isModuleSpecifier(node) {
  const parent = node.parent
  return Boolean(
    parent &&
    (ts.isImportDeclaration(parent) ||
      ts.isExportDeclaration(parent) ||
      ts.isExternalModuleReference(parent) ||
      (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword))
  )
}

/** Unbranded visible "Orca" strings per shipped source file. */
export function collectUnbrandedSourceStrings() {
  const files = execFileSync(
    'git',
    ['grep', '-l', '-P', '\\bOrca\\b|\\b(on)?orca\\.dev\\b', '--', 'src/*.ts', 'src/*.tsx'],
    {
      cwd: repoRoot,
      encoding: 'utf8'
    }
  )
    .split('\n')
    .filter((file) => file && !NOT_SHIPPED.test(file) && !GENERATED_BUNDLES.includes(file))
  const counts = {}
  for (const file of files) {
    const text = fs.readFileSync(path.join(repoRoot, file), 'utf8')
    const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind)
    let count = 0
    const visit = (node) => {
      const literal =
        ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node) ||
        ts.isJsxText(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddle(node) ||
        ts.isTemplateTail(node)
      if (literal && !isModuleSpecifier(node)) {
        const found = countVisible(node.text)
        if (found > 0) {
          const callee = enclosingCallee(node, sourceFile)
          if (!BRANDING_CALLEE.test(callee) && !LOG_CALLEE.test(callee)) {
            count += found
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(sourceFile)
    if (count > 0) {
      counts[file] = count
    }
  }
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)))
}

export function readBaseline() {
  return fs.existsSync(BASELINE_PATH) ? JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) : {}
}

/** Files whose unbranded count grew past the reviewed baseline. */
export function newUnbrandedStrings(
  current = collectUnbrandedSourceStrings(),
  baseline = readBaseline()
) {
  return Object.entries(current)
    .filter(([file, count]) => count > (baseline[file] ?? 0))
    .map(([file, count]) => ({ file, count, baseline: baseline[file] ?? 0 }))
}

function main() {
  const current = collectUnbrandedSourceStrings()
  if (process.argv.includes('--update')) {
    fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(current, null, 2)}\n`)
    const total = Object.values(current).reduce((sum, count) => sum + count, 0)
    console.log(`Baseline: ${total} reviewed string(s) in ${Object.keys(current).length} file(s).`)
    return
  }
  const problems = []
  const docs = staleAgentDocs()
  if (docs.length > 0) {
    problems.push(
      `Agent docs still say "Orca" (run node config/scripts/octotek/brand-agent-docs.mjs --write):\n  ${docs.join('\n  ')}`
    )
  }
  const bundles = unbrandedGeneratedBundles()
  if (bundles.length > 0) {
    problems.push(
      `Generated skill bundles still say "Orca" (brand the docs, then run pnpm generate:plugin-authoring-skill-references and pnpm generate:skill-bundle-manifest):\n  ${bundles.join('\n  ')}`
    )
  }
  const added = newUnbrandedStrings(current)
  if (added.length > 0) {
    problems.push(
      `New visible "Orca" strings (wrap them in t()/translate()/translateMain()/brandAgentProse(), or review and run with --update):\n  ${added
        .map(({ file, count, baseline }) => `${file}: ${count} (was ${baseline})`)
        .join('\n  ')}`
    )
  }
  if (problems.length > 0) {
    console.error(problems.join('\n\n'))
    process.exitCode = 1
    return
  }
  console.log('No new visible "Orca" text.')
}

if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) {
  main()
}
