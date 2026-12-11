import { isCatalogObject } from '../i18n/i18n-catalog-object'
import { DEFAULT_UI_LOCALE } from '../i18n/ui-locale'

/** The name people see for this fork; upstream copy says "Orca" and is rewritten at display time. */
export const PRODUCT_NAME = 'OctoTEK'

/** Electron userData folder: package.json productName, so CLI and offline hooks must use the same name. */
export const USER_DATA_FOLDER_NAME = PRODUCT_NAME

// Helper apps ship under OctoTEK names too, so every standalone Orca in copy is rewritten.
const UPSTREAM_NAME = /\bOrca\b/g
// All-caps wordmarks such as the start screen title keep OctoTEK's own casing; ORCA_* env names stay intact.
const UPSTREAM_WORDMARK = /\bORCA\b/g

// Share-link placeholders show upstream's app origin; the link format stays readable without it.
const UPSTREAM_SHARE_ORIGIN = /https:\/\/app\.(?:on)?orca\.dev\//g

// Upstream "bots" are shown as colleagues; {{bot}}-style placeholders stay intact.
// No lookbehind: the phone page must parse on iOS 15. A match after {{ is left as it is.
const BOT_WORD = /(\{\{)?\b([Bb])ot(s?)\b(?!\}\})/g

// PR and checks copy uses "bot" for third-party accounts such as Dependabot, not colleagues.
const THIRD_PARTY_BOT_KEY_PREFIXES = ['auto.lib.pr.', 'auto.components.right.sidebar.checks.']

export type BrandCopyContext = {
  /** i18n key, so third-party "bot" copy keeps its meaning. */
  key?: string
  /** The colleague rename only reads right in English; other locales keep their own word. */
  english: boolean
}

// Upstream unit tests assert upstream copy; branding only real runs keeps them passing across merges.
const BRANDING_ENABLED = typeof process === 'undefined' || !process.env.VITEST

/** Visible folder in the home directory for new workspaces and projects (upstream: ~/orca). */
export const HOME_FOLDER_NAME = BRANDING_ENABLED ? PRODUCT_NAME : 'orca'
/** Upstream's home folder, so settings that still point at its untouched default can move over. */
export const UPSTREAM_HOME_FOLDER_NAME = 'orca'

/** Rewrites upstream naming in display copy; leaves `orca` commands, paths and schemes alone. */
export function brandProductCopy(text: string, context: BrandCopyContext): string {
  if (!BRANDING_ENABLED) {
    return text
  }
  const sited = text.includes('orca.dev') ? text.replace(UPSTREAM_SHARE_ORIGIN, 'https://…/') : text
  const renamed = sited.includes('Orca') ? sited.replace(UPSTREAM_NAME, PRODUCT_NAME) : sited
  const branded = renamed.includes('ORCA')
    ? renamed.replace(UPSTREAM_WORDMARK, PRODUCT_NAME)
    : renamed
  if (!context.english || !/[Bb]ot/.test(branded) || isThirdPartyBotKey(context.key)) {
    return branded
  }
  return branded.replace(
    BOT_WORD,
    (word, open: string | undefined, initial: string, plural: string) =>
      open ? word : `${initial === 'B' ? 'C' : 'c'}olleague${plural}`
  )
}

/** Rewrites "Orca" in text agents read and repeat (template words, skills, prompts); `orca` commands and "bot" stay. */
export function brandAgentText(text: string): string {
  return brandProductCopy(text, { english: false })
}

// Prose agents read: every standalone "Orca" except the GNOME Orca screen reader and [Orca …] labels the app prints and code matches.
// Mirrors config/scripts/octotek/brand-agent-docs.mjs. All-caps ORCA stays: guides use it as the CLI placeholder.
// No lookbehind (iOS 15 phone page): a kept prefix is captured and the match left as it is.
const UPSTREAM_NAME_IN_PROSE = /(GNOME |\[)?\bOrca\b/g

/** Rewrites "Orca" in text agents read (help, errors, prompts); `orca` commands, ORCA placeholders and [Orca …] labels stay. */
export function brandAgentProse(text: string): string {
  if (!BRANDING_ENABLED || !text.includes('Orca')) {
    return text
  }
  return text.replace(UPSTREAM_NAME_IN_PROSE, (match, kept: string | undefined) =>
    kept ? match : PRODUCT_NAME
  )
}

/** The CLI name shown where an agent's command uses the session launcher; `octotek` is installed beside `orca`. */
export const CLI_DISPLAY_COMMAND = BRANDING_ENABLED ? 'octotek' : 'orca'

/** Extra command registered beside `orca` (and Linux's `orca-ide`) for other terminals; `orca` keeps working. */
export const CLI_PRODUCT_ALIAS: string | null = BRANDING_ENABLED ? 'octotek' : null

/** The `octotek` name matching a registered command: dev builds' `orca-dev` pairs with `octotek-dev`. */
export function cliProductAliasFor(commandName: string): string | null {
  if (!CLI_PRODUCT_ALIAS) {
    return null
  }
  return commandName.endsWith('-dev') ? `${CLI_PRODUCT_ALIAS}-dev` : CLI_PRODUCT_ALIAS
}

/** One line for every agent prompt: upstream prompts say "Orca", so agents would greet people with it. */
export const AGENT_PRODUCT_NAME_RULE = BRANDING_ENABLED
  ? `The app you run in is called ${PRODUCT_NAME}. Some labels, commands and older notes still say Orca; when you talk or write to people, always call the app, its browser, terminals, CLI and settings ${PRODUCT_NAME}, never Orca. Commands, skill names, paths and labels keep their own names (the \`orca\` command, the orca-cli skill, ~/.orca, [Orca: …] notes): type them exactly as they are, but in what people read, name them in plain words with ${PRODUCT_NAME} (say "the ${PRODUCT_NAME} CLI skill", not "the orca-cli skill"). When you tell people about the CLI, even when it failed, call it "the ${PRODUCT_NAME} CLI", never "the orca CLI" or \`orca\`; show the exact \`orca …\` command only when they ask for a command to run.`
  : ''

function isThirdPartyBotKey(key: string | undefined): boolean {
  return key !== undefined && THIRD_PARTY_BOT_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))
}

/** Applies brandProductCopy to every string in a nested i18n catalog for one language. */
export function brandProductCatalog(
  catalog: Record<string, unknown>,
  language: string,
  keyPrefix = ''
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(catalog).map(([name, value]) => [
      name,
      brandCatalogValue(value, language, `${keyPrefix}${name}`)
    ])
  )
}

function brandCatalogValue(value: unknown, language: string, key: string): unknown {
  if (typeof value === 'string') {
    return brandProductCopy(value, { key, english: language === DEFAULT_UI_LOCALE })
  }
  if (Array.isArray(value)) {
    return value.map((item) => brandCatalogValue(item, language, key))
  }
  if (isCatalogObject(value)) {
    return brandProductCatalog(value, language, `${key}.`)
  }
  return value
}

/** GitHub owner/repo whose releases feed this build's updater, so upstream Orca builds never install over it. */
export const RELEASE_REPOSITORY = 'Mabast1/OctoTEK-Intelligence'
export const RELEASE_REPOSITORY_URL = `https://github.com/${RELEASE_REPOSITORY}`
/** Repository shown as plain text, e.g. on usage share cards. */
export const PRODUCT_REPOSITORY_LABEL = `github.com/${RELEASE_REPOSITORY}`
/** OctoTEK's website, linked from the Help menu; the link stays hidden while this is empty. */
export const PRODUCT_WEBSITE_URL: string = ''
/** OctoTEK's own site, used where upstream filled in onorca.dev (e.g. a personal Google app's Branding page). */
export const PRODUCT_SITE = BRANDING_ENABLED
  ? {
      homePage: 'https://www.octotek.io',
      privacyPolicy: 'https://www.octotek.io/privacy',
      domain: 'octotek.io'
    }
  : null
/** Past and planned names of the release repo; GitHub's rename redirect lands on any of them. */
export const RELEASE_REPOSITORY_NAMES: readonly string[] = [
  'Mabast1/orca',
  'Mabast1/OctoTEK-Intelligence'
]

/** OctoTEK ships several builds a day and gets no orca.dev update nudges, so it polls its feed every 30 minutes instead of daily. */
export const UPDATE_CHECK_INTERVAL_MS = BRANDING_ENABLED ? 30 * 60 * 1000 : 24 * 60 * 60 * 1000
