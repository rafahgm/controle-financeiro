// @vitest-environment nuxt
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import MilestonePlaceholder from '~/components/ui/MilestonePlaceholder.vue'
import { primaryNavigation, settingsNavigation } from '~/utils/navigation'

describe('navegação do shell', () => {
  it('segue a ordem definida em docs/UX_FLOWS.md', () => {
    expect(primaryNavigation.map(item => item.to)).toEqual([
      '/dashboard',
      '/transactions/income',
      '/transactions/expenses',
      '/recurrences',
      '/credit-cards',
      '/investments',
      '/reports/monthly',
      '/categories',
    ])

    expect(settingsNavigation.map(item => item.to)).toEqual([
      '/settings/profile',
      '/settings/security',
    ])
  })

  it('todo item tem rótulo em pt-BR e destino', () => {
    for (const item of [...primaryNavigation, ...settingsNavigation]) {
      expect(item.label).toBeTruthy()
      expect(item.to).toMatch(/^\//)
    }
  })
})

describe('milestonePlaceholder', () => {
  it('anuncia o título e o milestone responsável', async () => {
    const component = await mountSuspended(MilestonePlaceholder, {
      props: {
        id: 'dashboard',
        title: 'Dashboard',
        description: 'Resumo do mês.',
        milestone: 'M7',
      },
    })

    expect(component.text()).toContain('Dashboard')
    expect(component.text()).toContain('M7')
  })
})
