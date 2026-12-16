import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { pickWorkRole } from '../desktop/renderer-probes/onboarding-navigation'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

test.use({ dismissOnboarding: false, screenshot: 'off' })

async function finishWelcomeFlow(page: Page): Promise<string[]> {
  const modal = page.locator('[data-onboarding-modal]')
  const heading = modal.getByRole('heading').first()
  const titles: string[] = []
  await expect(heading).toBeVisible({ timeout: 30_000 })
  while ((await modal.count()) > 0) {
    const title = await heading.innerText()
    titles.push(title)
    await modal
      .locator('footer')
      .getByRole('button', { name: /^(Continue|Add your first project)\b/ })
      .click()
    await expect(modal.getByRole('heading', { name: title, exact: true })).toHaveCount(0)
  }
  return titles
}

function gitChrome(page: Page): {
  sourceControl: ReturnType<Page['locator']>
  tasks: ReturnType<Page['locator']>
} {
  return {
    sourceControl: page.getByRole('button', { name: /^Source Control\b/ }),
    tasks: page.getByRole('button', { name: /^Tasks\b/ })
  }
}

test('a non-developer role gets simple mode with git out of sight @golden', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await pickWorkRole(orcaPage, 'engineering')

  // Simple mode always uses Chat and skips developer setup pages.
  const titles = await finishWelcomeFlow(orcaPage)
  expect(titles).not.toContain('How do you want to work with agents?')
  expect(titles[0]).toBe('Pick your default agent')
  expect(titles).toHaveLength(3)
  const saved = await orcaPage.evaluate(async () => {
    const settings = await window.api.settings.get()
    return [settings.workRole, settings.workMode, settings.agentDefaultSurface]
  })
  expect(saved).toEqual(['engineering', 'simple', 'chat'])

  // The seeded git project stays open, with its git views hidden.
  const { sourceControl, tasks } = gitChrome(orcaPage)
  await expect(orcaPage.getByRole('button', { name: /^Explorer\b/ }).first()).toBeVisible()
  await expect(sourceControl).toHaveCount(0)
  await expect(tasks).toHaveCount(0)

  // A new project is a plain folder, one menu pick away; cloning a repo is not offered.
  await orcaPage.getByRole('button', { name: 'Add project', exact: true }).first().click()
  await expect(orcaPage.getByRole('menuitem', { name: /^Clone from URL/ })).toHaveCount(0)
  await orcaPage.getByRole('menuitem', { name: /^New project/ }).click()
  await expect(orcaPage.getByRole('heading', { name: 'Create a new project' })).toBeVisible()
  await orcaPage.keyboard.press('Escape')

  // Switching to Developer brings everything back without a restart.
  await orcaPage.evaluate(() =>
    window.__store!.getState().updateSettings({ workMode: 'developer' })
  )
  await expect(sourceControl.first()).toBeVisible()
  await expect(tasks.first()).toBeVisible()
})
