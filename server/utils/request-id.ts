import type { H3Event } from 'h3'
import { randomUUID } from 'node:crypto'

declare module 'h3' {
  interface H3EventContext {
    /** Correlaciona logs e Problem Details de uma mesma requisição. */
    requestId?: string
    /** Marca de início usada para calcular `durationMs`. */
    requestStartedAt?: number
  }
}

/** Obtém (ou cria) o identificador opaco da requisição atual. */
export function useRequestId(event: H3Event): string {
  const existing = event.context.requestId

  if (typeof existing === 'string' && existing !== '') {
    return existing
  }

  const generated = randomUUID()
  event.context.requestId = generated

  return generated
}
