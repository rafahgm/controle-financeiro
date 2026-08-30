import type pg from 'pg'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createVerifiedUser } from '~~/test/fixtures/auth'
import { createMigrationPool, createTestPool, prepareTestSchema, truncateAll } from '~~/test/fixtures/database'
import { closeDb, db } from '#server/db/client'
import { withUserDb } from '#server/db/context'
import { categories } from '#server/db/schema'
import { clearOutbox } from '#server/services/email/outbox'

/**
 * Segunda barreira de titularidade (D-015). As consultas abaixo omitem de
 * propósito o filtro `owner_id` que os repositórios sempre aplicam: quem recusa
 * as linhas aqui é a política do PostgreSQL.
 */
describe('isolamento por RLS', () => {
  const migrationPool = createMigrationPool()
  let runtimePool: pg.Pool
  let userA: { id: string, email: string }
  let userB: { id: string, email: string }

  beforeAll(async () => {
    await prepareTestSchema()
    runtimePool = createTestPool()
  })

  beforeEach(async () => {
    await truncateAll(migrationPool)
    clearOutbox()

    userA = await createVerifiedUser('rls-a@exemplo.test')
    userB = await createVerifiedUser('rls-b@exemplo.test')
  })

  afterAll(async () => {
    await runtimePool.end()
    await migrationPool.end()
    await closeDb()
  })

  it('cada titular enxerga apenas as próprias categorias', async () => {
    // Consulta sem filtro de proprietário, de propósito.
    const seenByA = await withUserDb(userA.id, tx => tx.select().from(categories))
    const seenByB = await withUserDb(userB.id, tx => tx.select().from(categories))

    expect(seenByA.length).toBeGreaterThan(0)
    expect(seenByB.length).toBe(seenByA.length)
    expect(seenByA.every(row => row.ownerId === userA.id)).toBe(true)
    expect(seenByB.every(row => row.ownerId === userB.id)).toBe(true)
  })

  it('não permite gravar em nome de outro titular', async () => {
    await expect(
      withUserDb(userA.id, tx => tx.insert(categories).values({
        id: randomUUID(),
        ownerId: userB.id,
        kind: 'expense',
        name: 'Invasão',
        normalizedName: 'invasão',
        icon: 'i-lucide-circle-dot',
        color: 'slate',
      })),
    ).rejects.toThrow()
  })

  it('não permite atualizar linha de outro titular', async () => {
    const [target] = await withUserDb(userB.id, tx => tx.select().from(categories).limit(1))

    const updated = await withUserDb(userA.id, tx => tx
      .update(categories)
      .set({ name: 'Renomeada' })
      // Sem filtro por proprietário: só a política protege.
      .where(sql`${categories.id} = ${target?.id ?? ''}`)
      .returning({ id: categories.id }))

    expect(updated).toEqual([])
  })

  it('sem contexto de usuário nenhuma linha é visível', async () => {
    const result = await runtimePool.query<{ count: number }>(
      'select count(*)::int as count from categories',
    )

    expect(result.rows[0]?.count).toBe(0)
  })

  it('conexão reutilizada não carrega o contexto anterior', async () => {
    await withUserDb(userA.id, tx => tx.select().from(categories))

    // Mesmo pool, mesma conexão física: o `SET LOCAL` morreu no commit.
    const leaked = await db().execute(sql`select count(*)::int as count from categories`)

    expect(Number(leaked.rows[0]?.count)).toBe(0)
  })

  it('recusa contexto que não veio de uma sessão', async () => {
    await expect(withUserDb('nao-e-um-uuid', async () => undefined)).rejects.toThrow()
  })
})
