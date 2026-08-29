import { dbPool } from '#server/db/client'
import { assertDatabaseReady } from '#server/db/readiness'
import { useLogger } from '#server/utils/logger'
import { sendProblem } from '#server/utils/problem'

/**
 * Readiness: consulta barata no PostgreSQL com timeout curto e confirmação de
 * que o schema esperado foi migrado. Não depende de Google nem de e-mail e não
 * expõe versão, host ou detalhe do provedor.
 */
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'no-store')

  try {
    await assertDatabaseReady(dbPool())
  }
  catch {
    useLogger().warn('readiness.failed', {
      routeTemplate: '/api/health/ready',
      errorCode: 'DATABASE_UNAVAILABLE',
    })

    return sendProblem(event, {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      title: 'Serviço indisponível',
      detail: 'A aplicação não consegue atender requisições no momento.',
    })
  }

  return { status: 'ok' as const }
})
