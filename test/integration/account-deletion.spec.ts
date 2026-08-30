import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createVerifiedUser, TEST_PASSWORD } from '~~/test/fixtures/auth'
import { createMigrationPool, prepareTestSchema, truncateAll } from '~~/test/fixtures/database'
import { closeDb, db } from '#server/db/client'
import { withUserDb } from '#server/db/context'
import { categories, session, user, userPreferences } from '#server/db/schema'
import { revokeAllSessions } from '#server/modules/auth/account/service'
import { serverAuth } from '#server/modules/auth/instance'
import { clearOutbox } from '#server/services/email/outbox'

describe('exclusão de conta', () => {
  const pool = createMigrationPool()
  let owner: Awaited<ReturnType<typeof createVerifiedUser>>
  let neighbour: Awaited<ReturnType<typeof createVerifiedUser>>

  beforeAll(async () => {
    await prepareTestSchema()
  })

  beforeEach(async () => {
    await truncateAll(pool)
    clearOutbox()

    owner = await createVerifiedUser('exclusao@exemplo.test')
    neighbour = await createVerifiedUser('vizinha@exemplo.test')
  })

  afterAll(async () => {
    await pool.end()
    await closeDb()
  })

  it('revoga as sessões do titular sem tocar nas dos outros', async () => {
    const revoked = await revokeAllSessions(owner.id)

    expect(revoked).toBeGreaterThan(0)
    expect(await serverAuth().api.getSession({ headers: owner.headers })).toBeNull()
    expect(await serverAuth().api.getSession({ headers: neighbour.headers })).not.toBeNull()
  })

  it('remove usuário, preferências, categorias e sessões do banco ativo', async () => {
    await serverAuth().api.deleteUser({
      body: { password: TEST_PASSWORD },
      headers: owner.headers,
    })

    // Tabelas do Better Auth não têm RLS: a consulta direta é legítima aqui.
    const remainingUsers = await db().select().from(user).where(eq(user.id, owner.id))
    const remainingSessions = await db().select().from(session).where(eq(session.userId, owner.id))

    // Tabelas de domínio exigem contexto; sob o contexto do próprio titular as
    // linhas apareceriam se ainda existissem.
    const remainingPreferences = await withUserDb(owner.id, tx => tx.select().from(userPreferences))
    const remainingCategories = await withUserDb(owner.id, tx => tx.select().from(categories))

    expect(remainingUsers).toEqual([])
    expect(remainingPreferences).toEqual([])
    expect(remainingCategories).toEqual([])
    expect(remainingSessions).toEqual([])
  })

  it('preserva os dados de quem não pediu exclusão', async () => {
    await serverAuth().api.deleteUser({
      body: { password: TEST_PASSWORD },
      headers: owner.headers,
    })

    const neighbourCategories = await withUserDb(neighbour.id, tx => tx.select().from(categories))

    expect(neighbourCategories.length).toBeGreaterThan(0)
    expect(await serverAuth().api.getSession({ headers: neighbour.headers })).not.toBeNull()
  })
})
