import type { H3Event } from 'h3'
import { serverAuth } from '#server/modules/auth/instance'
import { emailNotVerified, unauthorized } from '#server/utils/errors'

/**
 * Guard de sessão do servidor (`docs/SECURITY.md` §4). Middleware de rota no
 * cliente melhora a navegação, mas o controle de acesso é este.
 */

export interface Actor {
  userId: string
  email: string
  emailVerified: boolean
}

/** Sessão sem exigir verificação: usado por rotas de conta e onboarding. */
export async function resolveSession(event: H3Event): Promise<Actor | undefined> {
  const session = await serverAuth().api.getSession({ headers: event.headers })

  if (!session) {
    return undefined
  }

  return {
    userId: session.user.id,
    email: session.user.email,
    emailVerified: session.user.emailVerified,
  }
}

/**
 * Exige sessão válida e e-mail verificado. Contas Google chegam verificadas
 * pelo fluxo do Better Auth; contas por senha precisam confirmar antes de
 * acessar qualquer dado financeiro (AUTH-003).
 */
export async function requireSession(event: H3Event): Promise<Actor> {
  const actor = await resolveSession(event)

  if (!actor) {
    throw unauthorized()
  }

  if (!actor.emailVerified) {
    throw emailNotVerified()
  }

  return actor
}
