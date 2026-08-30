import type pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  countAppliedMigrations,
  createMigrationPool,
  migrateTestDatabase,
  resetTestDatabase,
} from '~~/test/fixtures/database'

describe('migrações em banco limpo', () => {
  let pool: pg.Pool

  beforeAll(async () => {
    pool = createMigrationPool()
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

  it('cria exatamente as tabelas previstas até o M2', async () => {
    const result = await pool.query<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
    )

    expect(result.rows.map(row => row.table_name)).toEqual([
      'account',
      'categories',
      'session',
      'user',
      'user_preferences',
      'verification',
    ])
  })

  it('protege as tabelas de domínio com RLS forçado', async () => {
    const result = await pool.query<{ relname: string, forced: boolean }>(
      `select relname, relforcerowsecurity as forced
       from pg_class
       where relname in ('categories', 'user_preferences')
       order by relname`,
    )

    expect(result.rows).toEqual([
      { relname: 'categories', forced: true },
      { relname: 'user_preferences', forced: true },
    ])
  })
})
