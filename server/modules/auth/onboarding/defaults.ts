import type { CategoryColor, CategoryIcon, TransactionKind } from '~~/shared/schemas/categories'

export interface DefaultCategory {
  kind: TransactionKind
  name: string
  icon: CategoryIcon
  color: CategoryColor
}

/**
 * Categorias padrão sugeridas em `docs/PRODUCT_SPEC.md` §5. São copiadas para
 * o titular no onboarding, nunca referenciadas como linhas globais
 * (`docs/DATA_MODEL.md` §10).
 */
export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  { kind: 'income', name: 'Salário', icon: 'i-lucide-banknote', color: 'green' },
  { kind: 'income', name: 'Bônus', icon: 'i-lucide-gift', color: 'teal' },
  { kind: 'income', name: 'Freelance', icon: 'i-lucide-briefcase', color: 'sky' },
  { kind: 'income', name: 'Rendimentos', icon: 'i-lucide-trending-up', color: 'blue' },
  { kind: 'income', name: 'Reembolso', icon: 'i-lucide-receipt', color: 'violet' },
  { kind: 'income', name: 'Outros', icon: 'i-lucide-circle-dot', color: 'slate' },

  { kind: 'expense', name: 'Moradia', icon: 'i-lucide-house', color: 'amber' },
  { kind: 'expense', name: 'Alimentação', icon: 'i-lucide-utensils', color: 'orange' },
  { kind: 'expense', name: 'Transporte', icon: 'i-lucide-car', color: 'sky' },
  { kind: 'expense', name: 'Saúde', icon: 'i-lucide-heart-pulse', color: 'red' },
  { kind: 'expense', name: 'Educação', icon: 'i-lucide-graduation-cap', color: 'blue' },
  { kind: 'expense', name: 'Lazer', icon: 'i-lucide-party-popper', color: 'pink' },
  { kind: 'expense', name: 'Assinaturas', icon: 'i-lucide-repeat', color: 'violet' },
  { kind: 'expense', name: 'Impostos', icon: 'i-lucide-landmark', color: 'slate' },
  { kind: 'expense', name: 'Compras', icon: 'i-lucide-shopping-bag', color: 'teal' },
  { kind: 'expense', name: 'Outros', icon: 'i-lucide-circle-dot', color: 'slate' },
]
