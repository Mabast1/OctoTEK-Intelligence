import { expect, type Page } from '@stablyai/playwright-test'

export async function chooseOnboardingAgentSurface(
  page: Page,
  surface: 'chat' | 'terminal' = 'terminal'
): Promise<void> {
  await expect(
    page.getByRole('heading', { name: 'How do you want to work with agents?', exact: true })
  ).toBeVisible({ timeout: 30_000 })
  const modal = page.locator('[data-onboarding-modal]')
  const name = surface === 'chat' ? /^Chat\b/ : /^Terminal\b/
  const option = modal.getByRole('radio', { name }).or(modal.getByRole('button', { name }))
  await option.click()
  await expect(
    option.and(modal.locator('[aria-checked="true"], [aria-pressed="true"]'))
  ).toBeVisible()
  await page
    .locator('footer')
    .getByRole('button', { name: /^Continue\b/ })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Pick your default agent', exact: true })
  ).toBeVisible()
}

/** Answers the first-run "What kind of work do you do?" that opens the welcome flow. */
export async function pickWorkRole(page: Page, role = 'developer'): Promise<void> {
  const picker = page.locator('[data-work-role-picker]')
  await expect(picker).toBeVisible({ timeout: 30_000 })
  await picker.locator(`[data-work-role="${role}"]`).click()
  await picker.getByRole('button', { name: /^Continue\b/ }).click()
  await expect(picker).toHaveCount(0)
}
