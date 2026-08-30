import type { Page } from '@playwright/test'

interface NuxtWindow {
  useNuxtApp?: () => { isHydrating: boolean }
}

/**
 * Navega e espera a hidratação terminar. Sem isso, um clique pode acontecer
 * antes de o Vue assumir a página e simplesmente não fazer nada — o mesmo
 * sinal usado pelo `waitUntil: 'hydration'` do `@nuxt/test-utils`.
 */
export async function gotoHydrated(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await page.waitForFunction(
    () => (window as NuxtWindow).useNuxtApp?.().isHydrating === false,
  )
}
