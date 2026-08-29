import type pg from 'pg'

/**
 * Verificação usada pelo readiness. Fica fora do handler para poder ser
 * exercitada contra PostgreSQL real nos testes de integração.
 */

/** Tabela criada pelo Drizzle Kit ao aplicar a primeira migração. */
export const MIGRATIONS_TABLE = 'drizzle.__drizzle_migrations'

export const READINESS_TIMEOUT_MS = 2_000

export class DatabaseNotReadyError extends Error {
  constructor(reason: string) {
    super(`Banco indisponível: ${reason}`)
    this.name = 'DatabaseNotReadyError'
  }
}

async function withTimeout<T>(operation: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined

  try {
    return await Promise.race([
      operation,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new DatabaseNotReadyError('timeout')), timeoutMs)
      }),
    ])
  }
  finally {
    if (timer !== undefined) {
      clearTimeout(timer)
    }
  }
}

/**
 * Confirma que o processo alcança o PostgreSQL e que o schema esperado já foi
 * migrado. Lança `DatabaseNotReadyError` em qualquer outra situação.
 */
export async function assertDatabaseReady(
  pool: pg.Pool,
  timeoutMs: number = READINESS_TIMEOUT_MS,
): Promise<void> {
  const query = pool
    .query<{ applied: number }>(`select count(*)::int as applied from ${MIGRATIONS_TABLE}`)
    .then((result) => {
      if ((result.rows[0]?.applied ?? 0) < 1) {
        throw new DatabaseNotReadyError('nenhuma migração aplicada')
      }
    })
    .catch((cause: unknown) => {
      if (cause instanceof DatabaseNotReadyError) {
        throw cause
      }

      throw new DatabaseNotReadyError('consulta rejeitada')
    })

  await withTimeout(query, timeoutMs)
}
