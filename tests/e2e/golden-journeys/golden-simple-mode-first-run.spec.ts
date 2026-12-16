import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { pickWorkRole } from '../desktop/renderer-probes/onboarding-navigation'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

test.use({ dismissOnboarding: false, seedTestRepo: false, screenshot: 'off' })

test('a first run in simple mode opens on the start screen, not a terminal @golden', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await pickWorkRole(orcaPage, 'engineering')

  const modal = orcaPage.locator('[data-onboarding-modal]')
  await expect(modal).toBeVisible({ timeout: 30_000 })
  while ((await modal.count()) > 0) {
    const heading = modal.getByRole('heading').first()
    const title = await heading.innerText()
    await modal
      .locator('footer')
      .getByRole('button', { name: /^(Continue|Add your first project)\b/ })
      .click()
    await expect(modal.getByRole('heading', { name: title, exact: true })).toHaveCount(0)
  }

  // The starter "~" home project is gone, so nothing opens a terminal.
  await expect.poll(() => orcaPage.evaluate(() => window.__store!.getState().repos.length)).toBe(0)
  await expect(orcaPage.locator('[data-pintella-pmark]')).toBeVisible()
  await expect(orcaPage.getByRole('button', { name: 'New project', exact: true })).toBeVisible()
  await expect(orcaPage.locator('.xterm')).toHaveCount(0)
})
