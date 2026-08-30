import type { EventHandler, EventHandlerRequest, H3Event } from 'h3'
import { ProblemError } from '#server/utils/errors'
import { toRouteTemplate } from '#server/utils/http'
import { useLogger } from '#server/utils/logger'
import { sendProblem } from '#server/utils/problem'
import { enforceRateLimit } from '#server/utils/rate-limit'
import { useRequestId } from '#server/utils/request-id'

/**
 * Envelope dos handlers de domínio. Traduz erros conhecidos para Problem
 * Details e transforma qualquer falha inesperada em 500 com `requestId`, sem
 * vazar stack trace, SQL ou detalhe de provedor (`docs/API.md` §3).
 */
export function defineApiHandler<T>(
  handler: (event: H3Event) => Promise<T>,
): EventHandler<EventHandlerRequest, Promise<T | ReturnType<typeof sendProblem>>> {
  return defineEventHandler(async (event) => {
    // Dados autenticados nunca entram em cache compartilhado.
    setResponseHeader(event, 'cache-control', 'private, no-store')

    try {
      enforceRateLimit(event)

      return await handler(event)
    }
    catch (error) {
      if (error instanceof ProblemError) {
        useLogger().info('api.rejected', {
          requestId: useRequestId(event),
          routeTemplate: toRouteTemplate(event.path),
          statusCode: error.status,
          errorCode: error.code,
        })

        return sendProblem(event, {
          status: error.status,
          code: error.code,
          title: error.title,
          detail: error.detail,
          errors: error.fieldErrors,
        })
      }

      useLogger().error('api.failed', {
        requestId: useRequestId(event),
        routeTemplate: toRouteTemplate(event.path),
        statusCode: 500,
        errorCode: 'INTERNAL_ERROR',
      })

      return sendProblem(event, {
        status: 500,
        code: 'INTERNAL_ERROR',
        title: 'Erro inesperado',
        detail: 'Não foi possível concluir a operação. Tente novamente.',
      })
    }
  })
}
