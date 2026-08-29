import { describe, expect, it } from 'vitest'
import { buildProblem, PROBLEM_TYPE_BASE } from '#server/utils/problem'

describe('buildProblem', () => {
  it('deriva o `type` a partir do código', () => {
    const problem = buildProblem({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      title: 'Serviço indisponível',
      detail: 'A aplicação não consegue atender requisições no momento.',
      requestId: 'req-1',
    })

    expect(problem.type).toBe(`${PROBLEM_TYPE_BASE}service-unavailable`)
    expect(problem).toMatchObject({ status: 503, code: 'SERVICE_UNAVAILABLE', requestId: 'req-1' })
  })

  it('omite campos opcionais vazios', () => {
    const problem = buildProblem({
      status: 500,
      code: 'INTERNAL_ERROR',
      title: 'Erro inesperado',
      detail: 'Tente novamente.',
      requestId: 'req-2',
      errors: [],
    })

    expect(problem).not.toHaveProperty('errors')
    expect(problem).not.toHaveProperty('instance')
  })

  it('mantém erros de campo quando existem', () => {
    const problem = buildProblem({
      status: 422,
      code: 'VALIDATION_ERROR',
      title: 'Dados inválidos',
      detail: 'Revise os campos informados.',
      requestId: 'req-3',
      instance: '/api/v1/transactions',
      errors: [{ path: 'amountMinor', code: 'too_small', message: 'O valor deve ser maior que zero.' }],
    })

    expect(problem.errors).toHaveLength(1)
    expect(problem.instance).toBe('/api/v1/transactions')
  })
})
