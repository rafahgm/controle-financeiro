import { describe, expect, it } from 'vitest'
import { toRouteTemplate } from '#server/utils/http'

describe('toRouteTemplate', () => {
  it('preserva rotas estáticas', () => {
    expect(toRouteTemplate('/api/health/ready')).toBe('/api/health/ready')
  })

  it('normaliza a raiz', () => {
    expect(toRouteTemplate('/')).toBe('/')
    expect(toRouteTemplate('')).toBe('/')
  })

  it('remove query string e fragmento', () => {
    expect(toRouteTemplate('/api/v1/transactions?from=2026-08-01&cursor=abc')).toBe(
      '/api/v1/transactions',
    )
  })

  it('substitui identificadores por marcador', () => {
    expect(toRouteTemplate('/api/v1/credit-cards/7b49ae81-14eb-4ae2-8909-b184683beec7/invoices'))
      .toBe('/api/v1/credit-cards/:id/invoices')
    expect(toRouteTemplate('/api/v1/transactions/42')).toBe('/api/v1/transactions/:id')
  })

  it('substitui segmentos opacos longos que poderiam conter token', () => {
    expect(toRouteTemplate('/reset-password/aVeryLongOpaqueTokenValue')).toBe(
      '/reset-password/:id',
    )
  })
})
