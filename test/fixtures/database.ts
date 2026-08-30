import process from 'node:process'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'

export const MIGRATIONS_FOLDER = 'server/db/migrations'

/**
 * Só aceita um banco explicitamente nomeado como de teste. Isso impede que uma
 * suíte apague o banco de desenvolvimento por engano.
 */
function requireTestUrl(name: 'TEST_DATABASE_URL' | 'TEST_MIGRATION_DATABASE_URL'): string {
  const url = process.env[name]

  if (!url) {
    throw new Error(`Defina ${name} para rodar os testes de integração. Veja .env.example.`)
  }

  const databaseName = new URL(url).pathname.replace('/', '')

  if (!databaseName.endsWith('_test')) {
    throw new Error(`${name} deve apontar para um banco cujo nome termina em \`_test\`.`)
  }

  return url
}

/** Conexão do papel de runtime: sujeita a RLS, como a aplicação. */
export function testDatabaseUrl(): string {
  return requireTestUrl('TEST_DATABASE_URL')
}

/** Conexão do papel de migração: dona do schema, usada para preparar cenários. */
export function testMigrationDatabaseUrl(): string {
  return requireTestUrl('TEST_MIGRATION_DATABASE_URL')
}

export function createTestPool(url: string = testDatabaseUrl()): pg.Pool {
  return new pg.Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 5_000 })
}

export function createMigrationPool(): pg.Pool {
  return createTestPool(testMigrationDatabaseUrl())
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

/** Schema limpo e migrado, pronto para um arquivo de teste. */
export async function prepareTestSchema(): Promise<void> {
  const pool = createMigrationPool()

  try {
    await resetTestDatabase(pool)
    await migrateTestDatabase(pool)
  }
  finally {
    await pool.end()
  }
}

/** Remove os dados entre casos sem recriar o schema. */
export async function truncateAll(pool: pg.Pool): Promise<void> {
  await pool.query('truncate table "user" restart identity cascade')
}

export async function countAppliedMigrations(pool: pg.Pool): Promise<number> {
  const result = await pool.query<{ applied: number }>(
    'select count(*)::int as applied from drizzle.__drizzle_migrations',
  )

  return result.rows[0]?.applied ?? 0
}
