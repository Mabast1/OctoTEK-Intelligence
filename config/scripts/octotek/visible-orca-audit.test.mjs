import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { brandAgentDoc } from './brand-agent-docs.mjs'
import {
  collectUnbrandedSourceStrings,
  newUnbrandedStrings,
  readBaseline,
  staleAgentDocs,
  unbrandedGeneratedBundles
} from './visible-orca-audit.mjs'

const BRAND = JSON.parse(
  readFileSync(new URL('../../../src/shared/branding/brand.json', import.meta.url), 'utf8')
)
const { previousProductNames } = BRAND
// What people read: the name with its trademark sign.
const PRODUCT = `${BRAND.productName}${BRAND.trademark ?? ''}`

describe('OctoTEK visible "Orca" audit', () => {
  it('rewrites the app name in agent docs but keeps commands, placeholders and labels', () => {
    expect(
      brandAgentDoc(
        "Use Orca's browser. Run `orca status` or ORCA open; ORCA_CLI_COMMAND, OrcaEvents, the GNOME Orca screen reader and [Orca event: …] stay."
      )
    ).toBe(
      `Use ${PRODUCT}'s browser. Run \`orca status\` or ORCA open; ORCA_CLI_COMMAND, OrcaEvents, the GNOME Orca screen reader and [Orca event: …] stay.`
    )
  })

  it('rewrites earlier product names in agent docs but keeps repo names and file names', () => {
    for (const previous of previousProductNames.filter((name) => name !== BRAND.productName)) {
      expect(brandAgentDoc(`Inside a ${previous}-managed terminal, ${previous} runs it.`)).toBe(
        `Inside a ${PRODUCT}-managed terminal, ${PRODUCT} runs it.`
      )
      expect(brandAgentDoc(`Mabast1/${previous}-Intelligence and ${previous}.app`)).toBe(
        `Mabast1/${previous}-Intelligence and ${previous}.app`
      )
    }
  })

  it("swaps upstream's site for OctoTEK's in agent docs", () => {
    expect(
      brandAgentDoc(
        'home page `https://www.onorca.dev`, privacy policy `https://www.onorca.dev/privacy`, authorized domain `onorca.dev`'
      )
    ).toBe(
      'home page `https://www.octotek.io`, privacy policy `https://www.octotek.io/privacy`, authorized domain `octotek.io`'
    )
  })

  it('finds no agent doc that still says Orca', () => {
    expect(staleAgentDocs()).toEqual([])
  })

  it('finds no shipped skill bundle that still says Orca', () => {
    expect(unbrandedGeneratedBundles()).toEqual([])
  })

  it('finds no visible Orca string beyond the reviewed baseline', () => {
    expect(newUnbrandedStrings(collectUnbrandedSourceStrings(), readBaseline())).toEqual([])
  }, 120_000)

  it('flags a file whose count grows', () => {
    expect(newUnbrandedStrings({ 'src/a.ts': 2, 'src/b.ts': 1 }, { 'src/a.ts': 1 })).toEqual([
      { file: 'src/a.ts', count: 2, baseline: 1 },
      { file: 'src/b.ts', count: 1, baseline: 0 }
    ])
  })
})
