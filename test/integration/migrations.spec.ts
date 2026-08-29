import type pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  countAppliedMigrations,
  createTestPool,
  migrateTestDatabase,
  resetTestDatabase,
} from '~~/test/fixtures/database'

describe('migrações em banco limpo', () => {
  let pool: pg.Pool

  beforeAll(async () => {
    pool = createTestPool()
    await resetTestDatabase(pool)
  })

  afterAll(async () => {
    await pool.end()
  })

  it('aplica a migração de baseline', async () => {
    await migrateTestDatabase(pool)

    expect(await countAppliedMigrations(pool)).toBeGreaterThanOrEqual(1)
  })

  it('é idempotente quando executada novamente', async () => {
    const before = await countAppliedMigrations(pool)

    await migrateTestDatabase(pool)

    expect(await countAppliedMigrations(pool)).toBe(before)
  })

  it('não cria tabela de domínio no M1', async () => {
    const result = await pool.query<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public'`,
    )

    expect(result.rows).toHaveLength(0)
  })
})
