import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createVerifiedUser } from '~~/test/fixtures/auth'
import { createMigrationPool, prepareTestSchema, truncateAll } from '~~/test/fixtures/database'
import { closeDb } from '#server/db/client'
import { withUserDb } from '#server/db/context'
import { categories, userPreferences } from '#server/db/schema'
import { DEFAULT_CATEGORIES } from '#server/modules/auth/onboarding/defaults'
import { ensureUserOnboarding } from '#server/modules/auth/onboarding/service'
import { getPreferences, updatePreferences } from '#server/modules/auth/preferences/service'
import { clearOutbox } from '#server/services/email/outbox'

describe('onboarding e preferências', () => {
  const pool = createMigrationPool()
  let actor: { userId: string, email: string, emailVerified: boolean }

  beforeAll(async () => {
    await prepareTestSchema()
  })

  beforeEach(async () => {
    await truncateAll(pool)
    clearOutbox()

    const user = await createVerifiedUser('onboarding@exemplo.test')
    actor = { userId: user.id, email: user.email, emailVerified: true }
  })

  afterAll(async () => {
    await pool.end()
    await closeDb()
  })

  it('cria preferências e categorias padrão junto da conta', async () => {
    const rows = await withUserDb(actor.userId, tx => tx.select().from(categories))
    const [preferences] = await withUserDb(actor.userId, tx => tx.select().from(userPreferences))

    expect(rows).toHaveLength(DEFAULT_CATEGORIES.length)
    expect(preferences?.timezone).toBe('America/Sao_Paulo')
    expect(preferences?.locale).toBe('pt-BR')
    expect(preferences?.currencyCode).toBe('BRL')
    expect(preferences?.forecastMonths).toBe(12)
    expect(preferences?.onboardingCompletedAt).toBeNull()
  })

  it('é idempotente', async () => {
    expect(await ensureUserOnboarding(actor.userId)).toBe(false)

    const rows = await withUserDb(actor.userId, tx => tx.select().from(categories))

    expect(rows).toHaveLength(DEFAULT_CATEGORIES.length)
  })

  it('não recria categoria padrão que o titular renomeou', async () => {
    await withUserDb(actor.userId, tx => tx
      .update(categories)
      .set({ name: 'Salário líquido', normalizedName: 'salário líquido' })
      .where(eq(categories.normalizedName, 'salário')))

    await ensureUserOnboarding(actor.userId)

    const rows = await withUserDb(actor.userId, tx => tx.select().from(categories))
    const names = rows.map(row => row.name)

    expect(rows).toHaveLength(DEFAULT_CATEGORIES.length)
    expect(names).toContain('Salário líquido')
    expect(names).not.toContain('Salário')
  })

  it('devolve o DTO de preferências previsto no contrato', async () => {
    const preferences = await getPreferences(actor)

    expect(preferences).toMatchObject({
      timezone: 'America/Sao_Paulo',
      locale: 'pt-BR',
      currencyCode: 'BRL',
      forecastMonths: 12,
      onboardingCompleted: false,
    })
    expect(() => new Date(preferences.updatedAt).toISOString()).not.toThrow()
  })

  it('atualiza timezone, horizonte e conclusão do onboarding', async () => {
    const updated = await updatePreferences(actor, {
      timezone: 'America/Manaus',
      forecastMonths: 24,
      onboardingCompleted: true,
    })

    expect(updated).toMatchObject({
      timezone: 'America/Manaus',
      forecastMonths: 24,
      onboardingCompleted: true,
    })

    // Reabrir o checklist volta a marca para nulo.
    const reopened = await updatePreferences(actor, { onboardingCompleted: false })

    expect(reopened.onboardingCompleted).toBe(false)
  })
})
