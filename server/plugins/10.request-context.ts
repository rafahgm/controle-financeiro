import { toRouteTemplate } from '#server/utils/http'
import { useLogger } from '#server/utils/logger'
import { useRequestId } from '#server/utils/request-id'

const HEALTH_PREFIX = '/api/health/'

function statusCodeOf(error: unknown): number {
  if (typeof error === 'object' && error !== null && 'statusCode' in error) {
    const { statusCode } = error as { statusCode?: unknown }

    if (typeof statusCode === 'number') {
      return statusCode
    }
  }

  return 500
}

/**
 * Correlação e log de acesso. Somente campos da allowlist do logger são
 * emitidos; corpo, query e cabeçalhos nunca são registrados.
 */
export default defineNitroPlugin((nitroApp) => {
  const logger = useLogger()

  nitroApp.hooks.hook('request', (event) => {
    event.context.requestStartedAt = Date.now()
    setResponseHeader(event, 'x-request-id', useRequestId(event))
  })

  nitroApp.hooks.hook('afterResponse', (event) => {
    const startedAt = event.context.requestStartedAt
    const routeTemplate = toRouteTemplate(event.path)
    const statusCode = getResponseStatus(event)

    const fields = {
      requestId: useRequestId(event),
      routeTemplate,
      method: event.method,
      statusCode,
      // Um ajuste de relógio não pode produzir métrica negativa.
      durationMs: startedAt === undefined ? 0 : Math.max(0, Date.now() - startedAt),
    }

    // Probes de orquestrador não devem dominar o log de acesso.
    if (routeTemplate.startsWith(HEALTH_PREFIX) && statusCode < 400) {
      logger.debug('http.request', fields)
      return
    }

    logger.info('http.request', fields)
  })

  nitroApp.hooks.hook('error', (error, { event }) => {
    if (!event) {
      logger.error('app.error', { errorCode: 'UNHANDLED_ERROR' })
      return
    }

    logger.error('http.error', {
      requestId: useRequestId(event),
      routeTemplate: toRouteTemplate(event.path),
      method: event.method,
      statusCode: statusCodeOf(error),
      errorCode: 'UNHANDLED_ERROR',
    })
  })
})
