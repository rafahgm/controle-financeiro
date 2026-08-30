import { eq } from 'drizzle-orm'
import { db } from '#server/db/client'
import { session } from '#server/db/schema'
import { useLogger } from '#server/utils/logger'

/**
 * Operações de conta que tocam tabelas de autenticação. Elas ficam fora de
 * `withUserDb` porque as tabelas do Better Auth não têm RLS de domínio
 * (`docs/DATA_MODEL.md` §3); por isso o filtro por usuário aqui é obrigatório e
 * o acesso é restrito a este serviço.
 */

/** Revoga todas as sessões do titular. Usado antes de excluir a conta. */
export async function revokeAllSessions(userId: string): Promise<number> {
  const revoked = await db()
    .delete(session)
    .where(eq(session.userId, userId))
    .returning({ id: session.id })

  useLogger().info('account.sessions_revoked', {
    operation: 'account.revoke_sessions',
    count: revoked.length,
  })

  return revoked.length
}
