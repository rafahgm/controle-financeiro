import { expect, test } from '@playwright/test'

test('a raiz abre o dashboard', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page).toHaveTitle(/Dashboard/)
})

test('a navegação principal alcança as áreas do MVP', async ({ page }) => {
  await page.goto('/transactions/expenses')

  await expect(page.getByRole('heading', { name: 'Saídas' }).first()).toBeVisible()
})
