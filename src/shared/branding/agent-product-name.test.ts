import { afterEach, describe, expect, it, vi } from 'vitest'
import BRAND from './brand.json'

// What people read: the name with its trademark sign.
const PRODUCT = `${BRAND.productName}${BRAND.trademark ?? ''}`

// Branding is off under Vitest so upstream tests keep passing; load the module as a real run sees it.
async function brandedModule() {
  vi.stubEnv('VITEST', '')
  vi.resetModules()
  return import('./product-brand')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('agent-facing product branding', () => {
  it('rewrites Orca in template words but keeps commands, labels and the word bot', async () => {
    const { brandAgentText } = await brandedModule()
    expect(brandAgentText('Your Orca workspaces')).toBe(`Your ${PRODUCT} workspaces`)
    expect(brandAgentText('Run `orca bot list` in ~/.orca')).toBe('Run `orca bot list` in ~/.orca')
    expect(brandAgentText('Set ORCA_HOME for the bot')).toBe('Set ORCA_HOME for the bot')
  })

  it('rewrites Orca in prose agents read but keeps placeholders, labels and the screen reader', async () => {
    const { brandAgentProse } = await brandedModule()
    expect(brandAgentProse("The first pass used Orca's Chromium browser.")).toBe(
      `The first pass used ${PRODUCT}'s Chromium browser.`
    )
    expect(
      brandAgentProse(
        '[Orca: note] GNOME Orca, `orca status`, ORCA open, ORCA_CLI_COMMAND, OrcaEvents'
      )
    ).toBe('[Orca: note] GNOME Orca, `orca status`, ORCA open, ORCA_CLI_COMMAND, OrcaEvents')
  })

  it("points people at the company's site, never upstream's", async () => {
    const { PRODUCT_SITE, brandProductCopy } = await brandedModule()
    expect(PRODUCT_SITE).toEqual({
      homePage: 'https://www.octotek.io',
      privacyPolicy: 'https://www.octotek.io/privacy',
      domain: 'octotek.io'
    })
    expect(brandProductCopy('https://app.orca.dev/skills/share/…', { english: true })).toBe(
      'https://…/skills/share/…'
    )
    const { GOOGLE_PERSONAL_APP_LINKS } = await import('../google/google-console-setup')
    expect(JSON.stringify(GOOGLE_PERSONAL_APP_LINKS)).not.toMatch(/orca\.dev/)
  })

  it('tells agents to call the app by the product name', async () => {
    const { AGENT_PRODUCT_NAME_RULE } = await brandedModule()
    expect(AGENT_PRODUCT_NAME_RULE).toContain(
      `always call the app, its browser, terminals, CLI and settings ${PRODUCT}, never Orca`
    )
    expect(AGENT_PRODUCT_NAME_RULE).toContain(`the ${PRODUCT} CLI skill`)
  })

  it('shows the session launcher as octotek in command rows, and only there', async () => {
    vi.stubEnv('VITEST', '')
    vi.resetModules()
    const { orcaCliDisplayToolInput, ORCA_CLI_SHELL_LAUNCHER } =
      await import('../cli/orca-cli-display-command')
    expect(
      orcaCliDisplayToolInput('Bash', `${ORCA_CLI_SHELL_LAUNCHER} artifacts share --help`)
    ).toBe(`${BRAND.cliCommand} artifacts share --help`)
    // A launcher quoted as an argument is text, not a command, so it stays as written.
    expect(orcaCliDisplayToolInput('Bash', `echo '${ORCA_CLI_SHELL_LAUNCHER}'`)).toBe(
      `echo '${ORCA_CLI_SHELL_LAUNCHER}'`
    )
  })

  it('tells agents to call the CLI by the product name in what people read', async () => {
    const { AGENT_PRODUCT_NAME_RULE } = await brandedModule()
    expect(AGENT_PRODUCT_NAME_RULE).toContain(`call it "the ${PRODUCT} CLI", never "the orca CLI"`)
  })

  it('rebrands Computer Use but keeps helper app names still on disk', async () => {
    const { brandProductCopy } = await brandedModule()
    const english = { english: true }
    expect(brandProductCopy('Orca Computer Use skill', english)).toBe(
      `${PRODUCT} Computer Use skill`
    )
    expect(brandProductCopy('Install the Orca Computer Use skill; macOS also', english)).toBe(
      `Install the ${PRODUCT} Computer Use skill; macOS also`
    )
    expect(brandProductCopy('Allow Orca Computer Use in Accessibility', english)).toBe(
      `Allow ${PRODUCT} Computer Use in Accessibility`
    )
    expect(brandProductCopy('Orca Agents', english)).toBe(`${PRODUCT} Agents`)
  })

  it('shows the product name where our own catalog copy still says an earlier name', async () => {
    const { renamePreviousProductName, PREVIOUS_PRODUCT_NAMES } = await brandedModule()
    for (const previous of PREVIOUS_PRODUCT_NAMES.filter((name) => name !== BRAND.productName)) {
      expect(renamePreviousProductName(`${previous} Website`)).toBe(`${PRODUCT} Website`)
      expect(renamePreviousProductName(`github.com/Mabast1/${previous}-Intelligence`)).toBe(
        `github.com/Mabast1/${previous}-Intelligence`
      )
      expect(renamePreviousProductName(`${previous}.app`)).toBe(`${previous}.app`)
    }
  })

  it('keeps the settings folder and Keychain name when the product is renamed', async () => {
    const { APP_STORAGE_NAME, USER_DATA_FOLDER_NAME } = await brandedModule()
    const packageJson = await import('../../../package.json')
    expect(APP_STORAGE_NAME).toBe('OctoTEK')
    expect(USER_DATA_FOLDER_NAME).toBe(APP_STORAGE_NAME)
    // Electron names the userData folder and macOS Keychain key after package.json productName.
    expect(packageJson.productName).toBe(APP_STORAGE_NAME)
  })

  it('stays out of the way in upstream tests', async () => {
    vi.resetModules()
    const { AGENT_PRODUCT_NAME_RULE, brandAgentText } = await import('./product-brand')
    expect(AGENT_PRODUCT_NAME_RULE).toBe('')
    expect(brandAgentText('Your Orca workspaces')).toBe('Your Orca workspaces')
  })
})
