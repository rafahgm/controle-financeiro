import type { NavigationMenuItem } from '@nuxt/ui'

/**
 * Ordem definida em `docs/UX_FLOWS.md` §2. As rotas de detalhe (cartão, fatura
 * e posição) entram junto das respectivas features.
 */
export const primaryNavigation: NavigationMenuItem[] = [
  { label: 'Dashboard', icon: 'i-lucide-layout-dashboard', to: '/dashboard' },
  { label: 'Entradas', icon: 'i-lucide-trending-up', to: '/transactions/income' },
  { label: 'Saídas', icon: 'i-lucide-trending-down', to: '/transactions/expenses' },
  { label: 'Recorrências', icon: 'i-lucide-repeat', to: '/recurrences' },
  { label: 'Cartões', icon: 'i-lucide-credit-card', to: '/credit-cards' },
  { label: 'Investimentos', icon: 'i-lucide-piggy-bank', to: '/investments' },
  { label: 'Resultado mensal', icon: 'i-lucide-bar-chart-3', to: '/reports/monthly' },
  { label: 'Categorias', icon: 'i-lucide-tags', to: '/categories' },
]

export const settingsNavigation: NavigationMenuItem[] = [
  { label: 'Perfil', icon: 'i-lucide-user', to: '/settings/profile' },
  { label: 'Segurança', icon: 'i-lucide-shield', to: '/settings/security' },
]
