/**
 * Liveness: confirma apenas que o processo responde. Não consulta banco nem
 * serviços externos e não expõe versão, host ou stack.
 */
export default defineEventHandler((event) => {
  setResponseHeader(event, 'cache-control', 'no-store')

  return { status: 'ok' as const }
})
