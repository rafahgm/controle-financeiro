import type { H3Event } from 'h3'

/**
 * Contrato `application/problem+json` descrito em `docs/API.md`.
 * Nenhum problema expõe stack trace, SQL, detalhe de provedor ou identificador
 * pertencente a outro titular.
 */

export const PROBLEM_TYPE_BASE = 'https://controle-financeiro.local/problems/'

export interface FieldError {
  path: string
  code: string
  message: string
}

export interface ProblemDetails {
  type: string
  title: string
  status: number
  detail: string
  instance?: string
  code: string
  requestId: string
  errors?: FieldError[]
}

export interface ProblemInput {
  status: number
  code: string
  title: string
  detail: string
  requestId: string
  /** Slug do `type`; por padrão deriva do `code`. */
  type?: string
  instance?: string
  errors?: FieldError[]
}

function toTypeSlug(code: string): string {
  return code.toLowerCase().replaceAll('_', '-')
}

export function buildProblem(input: ProblemInput): ProblemDetails {
  const problem: ProblemDetails = {
    type: `${PROBLEM_TYPE_BASE}${input.type ?? toTypeSlug(input.code)}`,
    title: input.title,
    status: input.status,
    detail: input.detail,
    code: input.code,
    requestId: input.requestId,
  }

  if (input.instance !== undefined) {
    problem.instance = input.instance
  }

  if (input.errors !== undefined && input.errors.length > 0) {
    problem.errors = input.errors
  }

  return problem
}

/** Escreve o problema na resposta com status e content-type corretos. */
export function sendProblem(event: H3Event, input: Omit<ProblemInput, 'requestId' | 'instance'>): ProblemDetails {
  const problem = buildProblem({
    ...input,
    requestId: useRequestId(event),
    instance: toRouteTemplate(event.path),
  })

  setResponseStatus(event, problem.status)
  setResponseHeader(event, 'content-type', 'application/problem+json; charset=utf-8')

  return problem
}
