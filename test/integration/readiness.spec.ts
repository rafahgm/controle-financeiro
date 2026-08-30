import type pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createMigrationPool, createTestPool, migrateTestDatabase, resetTestDatabase } from '~~/test/fixtures/database'
import { assertDatabaseReady, DatabaseNotReadyError } from '#server/db/readiness'

describe('readiness', () => {
  let pool: pg.Pool

  beforeAll(async () => {
    pool = createMigrationPool()
    await resetTestDatabase(pool)
  })

  afterAll(async () => {
    await pool.end()
  })

  it('recusa banco sem migração aplicada', async () => {
    await expect(assertDatabaseReady(pool)).rejects.toBeInstanceOf(DatabaseNotReadyError)
  })

  it('aceita banco migrado', async () => {
    await migrateTestDatabase(pool)

    await expect(assertDatabaseReady(pool)).resolves.toBeUndefined()
  })

  it('recusa banco inalcançável', async () => {
    const unreachable = createTestPool('postgres://ausente:ausente@127.0.0.1:1/controle_financeiro_test')

    try {
      await expect(assertDatabaseReady(unreachable)).rejects.toBeInstanceOf(DatabaseNotReadyError)
    }
    finally {
      await unreachable.end()
    }
  })

  it('respeita o timeout curto', async () => {
    const slow = {
      query: () => new Promise(() => {}),
    } as unknown as pg.Pool

    await expect(assertDatabaseReady(slow, 50)).rejects.toBeInstanceOf(DatabaseNotReadyError)
  })
})
