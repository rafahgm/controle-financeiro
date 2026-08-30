import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type * as schema from './schema'
import { sql } from 'drizzle-orm'
import { db } from './client'

/**
 * Contexto de titularidade no banco (D-015, `docs/DATA_MODEL.md` §8).
 *
 * Toda operação com dados de usuário roda dentro de `withUserDb`: uma
 * transação que define `app.current_user_id` com `SET LOCAL`. O valor morre no
 * commit/rollback, então a conexão volta ao pool sem contexto.
 */

export type UserDb = Parameters<
  Parameters<NodePgDatabase<typeof schema>['transaction']>[0]
>[0]

const USER_ID_PATTERN
  = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export class InvalidUserContextError extends Error {
  constructor() {
    super('O contexto de usuário precisa vir de uma sessão autenticada.')
    this.name = 'InvalidUserContextError'
  }
}

/** Garante que o identificador tem o formato gerado pelo servidor. */
export function assertUserId(userId: string): void {
  if (!USER_ID_PATTERN.test(userId)) {
    throw new InvalidUserContextError()
  }
}

export async function withUserDb<T>(
  userId: string,
  run: (tx: UserDb) => Promise<T>,
): Promise<T> {
  assertUserId(userId)

  return db().transaction(async (tx) => {
    // Parametrizado: o identificador nunca é interpolado no SQL.
    await tx.execute(sql`select set_config('app.current_user_id', ${userId}, true)`)

    return run(tx)
  })
}
