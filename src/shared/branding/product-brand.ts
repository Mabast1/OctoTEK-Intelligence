import { isCatalogObject } from '../i18n/i18n-catalog-object'
import { DEFAULT_UI_LOCALE } from '../i18n/ui-locale'
import BRAND from './brand.json'

// The product name lives only in brand.json (see BRAND.md); a rename is one edit there.

/** The name people see for this fork; upstream copy says "Orca" and is rewritten at display time. */
export const PRODUCT_NAME: string = BRAND.productName
/**
 * What people read: the name with its trademark sign (Pintella™). Use PRODUCT_NAME, never this, in
 * identifiers, file and bundle names, paths, folders and commands.
 */
export const PRODUCT_DISPLAY_NAME: string = `${BRAND.productName}${BRAND.trademark ?? ''}`
/** The company that makes the app; stays when the product is renamed. */
export const COMPANY_NAME: string = BRAND.company
export const PRODUCT_DOMAIN: string = BRAND.domain
export const PRODUCT_TAGLINE: string = BRAND.tagline
/** Names this product shipped under before; UI copy that still says them shows PRODUCT_NAME. */
export const PREVIOUS_PRODUCT_NAMES: readonly string[] = BRAND.previousProductNames

/**
 * FROZEN, never follows PRODUCT_NAME: package.json productName, so the Electron app name. It names the
 * settings folder and the macOS Keychain key ("OctoTEK Safe Storage") every saved sign-in is encrypted
 * with; changing it would lose all settings and saved passwords.
 */
export const APP_STORAGE_NAME = 'OctoTEK'

/** Visible names of the Mac helper apps; their bundle file names (OctoTEK … .app) are frozen paths. */
export const COMPUTER_USE_HELPER_NAME = `${PRODUCT_NAME} Computer Use`
export const TERMINAL_HOST_HELPER_NAME = `${PRODUCT_NAME} Agents`
/** FROZEN file name: the app, its launcher and builds find the helper by this path. */
export const COMPUTER_USE_HELPER_BUNDLE = 'OctoTEK Computer Use.app'

/** Electron userData folder: package.json productName, so CLI and offline hooks must use the same name. */
export const USER_DATA_FOLDER_NAME = APP_STORAGE_NAME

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
// "an Orca" reads wrong once the name starts with a consonant ("an Pintella").
const STARTS_WITH_VOWEL = /^[AEIOU]/i.test(PRODUCT_NAME)
const AN_PRODUCT = new RegExp(`\\b([Aa])n (${PRODUCT_NAME})\\b`, 'g')
export function fixProductArticle(text: string): string {
  return STARTS_WITH_VOWEL || !text.includes(PRODUCT_NAME)
    ? text
    : text.replace(AN_PRODUCT, '$1 $2')
}

export function brandProductCopy(text: string, context: BrandCopyContext): string {
  if (!BRANDING_ENABLED) {
    return text
  }
  const sited = text.includes('orca.dev') ? text.replace(UPSTREAM_SHARE_ORIGIN, 'https://…/') : text
  const renamed = sited.includes('Orca')
    ? fixProductArticle(sited.replace(UPSTREAM_NAME, PRODUCT_DISPLAY_NAME))
    : sited
  const branded = renamed.includes('ORCA')
    ? renamed.replace(UPSTREAM_WORDMARK, PRODUCT_DISPLAY_NAME)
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
  return fixProductArticle(
    text.replace(UPSTREAM_NAME_IN_PROSE, (match, kept: string | undefined) =>
      kept ? match : PRODUCT_DISPLAY_NAME
    )
  )
}

/** The CLI name shown where an agent's command uses the session launcher; it is installed beside `orca`. */
export const CLI_DISPLAY_COMMAND: string = BRANDING_ENABLED ? BRAND.cliCommand : 'orca'

/** Extra command registered beside `orca` (and Linux's `orca-ide`) for other terminals; `orca` keeps working. */
export const CLI_PRODUCT_ALIAS: string | null = BRANDING_ENABLED ? BRAND.cliCommand : null

/** The product command matching a registered command: dev builds' `orca-dev` pairs with `octotek-dev`. */
export function cliProductAliasFor(commandName: string): string | null {
  if (!CLI_PRODUCT_ALIAS) {
    return null
  }
  return commandName.endsWith('-dev') ? `${CLI_PRODUCT_ALIAS}-dev` : CLI_PRODUCT_ALIAS
}

/** One line for every agent prompt: upstream prompts say "Orca", so agents would greet people with it. */
export const AGENT_PRODUCT_NAME_RULE = BRANDING_ENABLED
  ? `The app you run in is called ${PRODUCT_DISPLAY_NAME}${previousNamesNote()}. Some labels, commands and older notes still say Orca; when you talk or write to people, always call the app, its browser, terminals, CLI and settings ${PRODUCT_DISPLAY_NAME}, never Orca. Commands, skill names, paths and labels keep their own names (the \`orca\` command, the orca-cli skill, ~/.orca, [Orca: …] notes): type them exactly as they are, but in what people read, name them in plain words with ${PRODUCT_DISPLAY_NAME} (say "the ${PRODUCT_DISPLAY_NAME} CLI skill", not "the orca-cli skill"). When you tell people about the CLI, even when it failed, call it "the ${PRODUCT_DISPLAY_NAME} CLI", never "the orca CLI" or \`orca\`; show the exact \`orca …\` command only when they ask for a command to run.`
  : ''

function previousNamesNote(): string {
  const previous = PREVIOUS_PRODUCT_NAMES.filter((name) => name !== PRODUCT_NAME)
  if (previous.length === 0) {
    return ''
  }
  const company =
    COMPANY_NAME && previous.includes(COMPANY_NAME)
      ? ` (${COMPANY_NAME} is still the company that makes it)`
      : ''
  return `; it used to be called ${previous.join(' and ')}${company}, so call the app ${PRODUCT_DISPLAY_NAME} even where older notes say ${previous.join(' or ')}`
}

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

// Earlier product names in this fork's own catalog copy; repo names, paths and file names (OctoTEK-…, OctoTEK.app) stay.
const RENAMED_FROM = PREVIOUS_PRODUCT_NAMES.filter((name) => name !== PRODUCT_NAME)
const PREVIOUS_NAME_IN_COPY =
  RENAMED_FROM.length > 0
    ? new RegExp(
        `\\b(?:${RENAMED_FROM.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b(?![./]\\w|-[A-Z])`,
        'g'
      )
    : null

/** Shows PRODUCT_NAME where this fork's own UI copy names the product by an earlier name. */
export function renamePreviousProductName(text: string): string {
  if (!BRANDING_ENABLED || !PREVIOUS_NAME_IN_COPY) {
    return text
  }
  return text.replace(PREVIOUS_NAME_IN_COPY, PRODUCT_DISPLAY_NAME)
}

function brandCatalogValue(value: unknown, language: string, key: string): unknown {
  if (typeof value === 'string') {
    return renamePreviousProductName(
      brandProductCopy(value, { key, english: language === DEFAULT_UI_LOCALE })
    )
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
export const RELEASE_REPOSITORY = 'Mabast1/Pintella'
export const RELEASE_REPOSITORY_URL = `https://github.com/${RELEASE_REPOSITORY}`
/** Repository shown as plain text, e.g. on usage share cards. */
export const PRODUCT_REPOSITORY_LABEL = `github.com/${RELEASE_REPOSITORY}`
/** Where manual-download buttons send people when an update can't install itself (brand.json). */
export const PRODUCT_DOWNLOAD_URL: string = BRANDING_ENABLED ? BRAND.downloadPage : ''
/** The product website, linked from the Help menu; hidden while empty. Set it to brand.json's website once that site is live. */
export const PRODUCT_WEBSITE_URL: string = ''
/** The company's own site, used where upstream filled in onorca.dev (e.g. a personal Google app's Branding page). */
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
  'Mabast1/OctoTEK-Intelligence',
  'Mabast1/Pintella'
]

/** OctoTEK ships several builds a day and gets no orca.dev update nudges, so it polls its feed every 30 minutes instead of daily. */
export const UPDATE_CHECK_INTERVAL_MS = BRANDING_ENABLED ? 30 * 60 * 1000 : 24 * 60 * 60 * 1000
