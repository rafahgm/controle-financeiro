import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { serverEnv } from '#server/utils/env'
import * as schema from './schema'

/**
 * Única camada autorizada a instanciar o cliente PostgreSQL. Repositórios usam
 * `db()`; qualquer operação com dados de usuário passará por `withUserDb` a
 * partir do M2, conforme `AGENTS.md`.
 */

const QUERY_TIMEOUT_MS = 10_000
const CONNECTION_TIMEOUT_MS = 5_000

let pool: pg.Pool | undefined
let database: NodePgDatabase<typeof schema> | undefined

function sslOption(mode: string): pg.PoolConfig['ssl'] {
  switch (mode) {
    case 'require':
      return { rejectUnauthorized: false }
    case 'verify-full':
      return { rejectUnauthorized: true }
    default:
      return false
  }
}

export function dbPool(): pg.Pool {
  if (!pool) {
    const env = serverEnv()

    pool = new pg.Pool({
      connectionString: env.DATABASE_URL,
      max: env.DATABASE_POOL_MAX,
      ssl: sslOption(env.DATABASE_SSL_MODE),
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
      statement_timeout: QUERY_TIMEOUT_MS,
      idle_in_transaction_session_timeout: QUERY_TIMEOUT_MS,
      application_name: 'controle-financeiro',
    })
  }

  return pool
}

export function db(): NodePgDatabase<typeof schema> {
  database ??= drizzle(dbPool(), { schema })
  return database
}

/** Encerra o pool no shutdown do processo e entre suítes de teste. */
export async function closeDb(): Promise<void> {
  const current = pool

  pool = undefined
  database = undefined

  if (current) {
    await current.end()
  }
}
