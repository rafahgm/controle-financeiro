import process from 'node:process'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'

export const MIGRATIONS_FOLDER = 'server/db/migrations'

/**
 * Só aceita um banco explicitamente nomeado como de teste. Isso impede que uma
 * suíte apague o banco de desenvolvimento por engano.
 */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL

  if (!url) {
    throw new Error(
      'Defina TEST_DATABASE_URL para rodar os testes de integração. Veja .env.example.',
    )
  }

  const databaseName = new URL(url).pathname.replace('/', '')

  if (!databaseName.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL deve apontar para um banco cujo nome termina em `_test`.')
  }

  return url
}

export function createTestPool(url: string = testDatabaseUrl()): pg.Pool {
  return new pg.Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 5_000 })
}

/** Deixa o banco de teste vazio, inclusive o journal de migrações. */
export async function resetTestDatabase(pool: pg.Pool): Promise<void> {
  await pool.query('drop schema if exists drizzle cascade')
  await pool.query('drop schema if exists public cascade')
  await pool.query('create schema public')
}

export async function migrateTestDatabase(pool: pg.Pool): Promise<void> {
  await migrate(drizzle(pool), { migrationsFolder: MIGRATIONS_FOLDER })
}

export async function countAppliedMigrations(pool: pg.Pool): Promise<number> {
  const result = await pool.query<{ applied: number }>(
    'select count(*)::int as applied from drizzle.__drizzle_migrations',
  )

  return result.rows[0]?.applied ?? 0
}
