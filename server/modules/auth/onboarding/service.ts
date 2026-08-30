import { randomUUID } from 'node:crypto'
import { normalizeName } from '~~/shared/utils/name'
import { withUserDb } from '#server/db/context'
import { categories, userPreferences } from '#server/db/schema'
import { useLogger } from '#server/utils/logger'
import { DEFAULT_CATEGORIES } from './defaults'

/**
 * Onboarding idempotente (ONB-001). Preferências e categorias padrão nascem na
 * mesma transação; a criação das preferências é o marcador de "já onboardado",
 * então renomear ou arquivar uma categoria padrão não faz ela voltar.
 */
export async function ensureUserOnboarding(userId: string): Promise<boolean> {
  const seeded = await withUserDb(userId, async (tx) => {
    const created = await tx
      .insert(userPreferences)
      .values({ userId })
      .onConflictDoNothing()
      .returning({ userId: userPreferences.userId })

    if (created.length === 0) {
      return false
    }

    await tx.insert(categories).values(
      DEFAULT_CATEGORIES.map(category => ({
        id: randomUUID(),
        ownerId: userId,
        kind: category.kind,
        name: category.name,
        normalizedName: normalizeName(category.name),
        icon: category.icon,
        color: category.color,
      })),
    )

    return true
  })

  if (seeded) {
    useLogger().info('onboarding.seeded', {
      operation: 'onboarding.seed',
      count: DEFAULT_CATEGORIES.length,
    })
  }

  return seeded
}
