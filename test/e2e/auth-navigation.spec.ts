import { expect, test } from '@playwright/test'
import { gotoHydrated } from './helpers'

/**
 * Navegação pública e proteção de rota. As jornadas completas das seis
 * histórias do MVP entram no M8; aqui verificamos o que o M2 entrega.
 */

test('visitante é levado ao login com o destino preservado', async ({ page }) => {
  await gotoHydrated(page, '/dashboard')

  await expect(page).toHaveURL(/\/login\?redirect=\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
})

test('a raiz também exige sessão', async ({ page }) => {
  await gotoHydrated(page, '/')

  await expect(page).toHaveURL(/\/login/)
})

test('o login oferece senha e Google', async ({ page }) => {
  await gotoHydrated(page, '/login')

  await expect(page.getByLabel('E-mail')).toBeVisible()
  await expect(page.getByLabel('Senha')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continuar com Google' })).toBeVisible()
})

test('o cadastro valida senha e confirmação antes de enviar', async ({ page }) => {
  await gotoHydrated(page, '/register')

  await page.getByLabel('Nome').fill('Pessoa de Teste')
  await page.getByLabel('E-mail').fill('pessoa@exemplo.test')
  await page.getByLabel('Senha', { exact: true }).fill('curta')
  await page.getByLabel('Confirmar senha').fill('diferente')
  await page.getByRole('button', { name: 'Criar conta' }).click()

  await expect(page.getByText('A senha precisa de ao menos 12 caracteres.')).toBeVisible()
  await expect(page.getByText('As senhas não coincidem.')).toBeVisible()
  await expect(page).toHaveURL(/\/register$/)
})

test('a recuperação responde sem revelar se o e-mail existe', async ({ page }) => {
  await gotoHydrated(page, '/forgot-password')

  await page.getByLabel('E-mail').fill('nao-existe@exemplo.test')
  await page.getByRole('button', { name: 'Enviar link' }).click()

  await expect(page.getByText(/Se existir uma conta com esse endereço/)).toBeVisible()
})
