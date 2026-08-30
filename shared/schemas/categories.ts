import { z } from 'zod'

/**
 * Allowlists de ícone e cor (`docs/SECURITY.md` §5): categorias não aceitam
 * HTML ou CSS arbitrário, apenas tokens conhecidos pela interface.
 */

export const CATEGORY_ICONS = [
  'i-lucide-banknote',
  'i-lucide-briefcase',
  'i-lucide-gift',
  'i-lucide-trending-up',
  'i-lucide-receipt',
  'i-lucide-circle-dot',
  'i-lucide-house',
  'i-lucide-utensils',
  'i-lucide-car',
  'i-lucide-heart-pulse',
  'i-lucide-graduation-cap',
  'i-lucide-party-popper',
  'i-lucide-repeat',
  'i-lucide-landmark',
  'i-lucide-shopping-bag',
] as const

export const CATEGORY_COLORS = [
  'slate',
  'red',
  'orange',
  'amber',
  'green',
  'teal',
  'sky',
  'blue',
  'violet',
  'pink',
] as const

export type CategoryIcon = (typeof CATEGORY_ICONS)[number]
export type CategoryColor = (typeof CATEGORY_COLORS)[number]

export const categoryIconSchema = z.enum(CATEGORY_ICONS)
export const categoryColorSchema = z.enum(CATEGORY_COLORS)
export const transactionKindSchema = z.enum(['income', 'expense'])

export type TransactionKind = z.infer<typeof transactionKindSchema>
